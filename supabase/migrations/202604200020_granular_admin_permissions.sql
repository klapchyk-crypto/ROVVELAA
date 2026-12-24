-- ============================================================================
-- Migration 0020: Granular Administrator Permissions (DB RLS, Triggers & RPCs)
-- ============================================================================
-- Safe, additive, idempotent migration for ROVVELA.
-- Enforces real database-level permission boundaries for appointed admins across:
--   1. `site_settings`       — Налаштування сайту, категорії, області, юр. документи, режими
--   2. `commissions_finance` — Комісії, ставки, борги, оплати, виплати, повернення, аудит
--   3. `banking_requisites`  — Банківські картки, IBAN, отримувач, банк, МФО, канали оплати
--   4. `users_listings`      — Користувачі, оголошення, модерація, тестувальники, бронювання
--
-- Security invariants:
--   - Primary Administrator (`is_primary_admin = true` / `klapchyk@gmail.com`)
--     always retains unrestricted access and is the ONLY account allowed to
--     appoint admins (by ID or email), edit `admin_permissions`, or revoke/delete admins.
--   - Legacy appointed admins with `admin_permissions IS NULL` default to full
--     access until explicitly restricted by the Primary Admin; explicit JSONB
--     objects fail closed (`false` for omitted keys).
--   - Zero reliance on `current_user` or `session_user` inside `SECURITY DEFINER`.
--   - Every `SECURITY DEFINER` function pins `set search_path = public` and sets
--     explicit `REVOKE ALL` / `GRANT`.
-- ============================================================================

-- 1. Add granular `admin_permissions` JSONB column on `public.profiles`
alter table public.profiles
  add column if not exists admin_permissions jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_admin_permissions_object_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_admin_permissions_object_check
      check (
        admin_permissions is null
        or jsonb_typeof(admin_permissions) = 'object'
      );
  end if;
end;
$$;

-- 2. Strict JSONB normalizer/validator for admin_permissions
create or replace function public.normalize_admin_permissions_jsonb(p_raw jsonb)
returns jsonb
language plpgsql
immutable
as $$
declare
  v_key text;
  v_val jsonb;
  v_site boolean;
  v_comm boolean;
  v_bank boolean;
  v_users boolean;
begin
  if p_raw is null then
    return jsonb_build_object(
      'site_settings', true,
      'commissions_finance', true,
      'banking_requisites', true,
      'users_listings', true
    );
  end if;

  if jsonb_typeof(p_raw) <> 'object' then
    raise exception 'admin_permissions must be a JSON object'
      using errcode = '22023';
  end if;

  for v_key, v_val in select * from jsonb_each(p_raw) loop
    if v_key not in (
      'site_settings', 'siteSettings',
      'commissions_finance', 'commissionsFinance',
      'banking_requisites', 'bankingRequisites',
      'users_listings', 'usersListings'
    ) then
      raise exception 'Unknown admin permission key: %', v_key
        using errcode = '22023';
    end if;
    if jsonb_typeof(v_val) <> 'boolean' then
      raise exception 'Admin permission "%" must be boolean', v_key
        using errcode = '22023';
    end if;
  end loop;

  v_site := coalesce(
    case when p_raw ? 'site_settings' then (p_raw ->> 'site_settings')::boolean end,
    case when p_raw ? 'siteSettings' then (p_raw ->> 'siteSettings')::boolean end,
    false
  );
  v_comm := coalesce(
    case when p_raw ? 'commissions_finance' then (p_raw ->> 'commissions_finance')::boolean end,
    case when p_raw ? 'commissionsFinance' then (p_raw ->> 'commissionsFinance')::boolean end,
    false
  );
  v_bank := coalesce(
    case when p_raw ? 'banking_requisites' then (p_raw ->> 'banking_requisites')::boolean end,
    case when p_raw ? 'bankingRequisites' then (p_raw ->> 'bankingRequisites')::boolean end,
    false
  );
  v_users := coalesce(
    case when p_raw ? 'users_listings' then (p_raw ->> 'users_listings')::boolean end,
    case when p_raw ? 'usersListings' then (p_raw ->> 'usersListings')::boolean end,
    false
  );

  return jsonb_build_object(
    'site_settings', v_site,
    'commissions_finance', v_comm,
    'banking_requisites', v_bank,
    'users_listings', v_users
  );
end;
$$;

revoke all on function public.normalize_admin_permissions_jsonb(jsonb) from public, anon;
grant execute on function public.normalize_admin_permissions_jsonb(jsonb) to authenticated, service_role;

-- 3. Authoritative DB helper: public.admin_has_permission(p_permission text)
create or replace function public.admin_has_permission(p_permission text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
begin
  if coalesce(auth.role(), '') = 'service_role' then
    return true;
  end if;

  if p_permission not in (
    'site_settings',
    'commissions_finance',
    'banking_requisites',
    'users_listings'
  ) then
    return false;
  end if;

  if v_uid is null then
    return false;
  end if;

  if public.is_primary_admin() then
    return true;
  end if;

  select * into v_profile
  from public.profiles p
  where (p.auth_user_id = v_uid or p.id = v_uid::text)
    and p.role = 'admin'
    and p.status = 'active'
  order by case when p.auth_user_id = v_uid then 0 else 1 end
  limit 1;

  if not found then
    return false;
  end if;

  -- Legacy appointed admins without explicit JSONB keep full standard access until restricted
  if v_profile.admin_permissions is null then
    return true;
  end if;

  return coalesce((v_profile.admin_permissions ->> p_permission)::boolean, false);
end;
$$;

revoke all on function public.admin_has_permission(text) from public, anon;
grant execute on function public.admin_has_permission(text) to authenticated, service_role;

-- 4. Harden profile privilege-escalation trigger with granular permission checks
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_caller_uid uuid := auth.uid();
  v_is_self boolean := (v_caller_uid is not null and (old.auth_user_id = v_caller_uid or old.id = v_caller_uid::text));
  v_old_is_primary boolean := coalesce(old.is_primary_admin, false)
    or (old.role = 'admin' and lower(coalesce(old.email, '')) = 'klapchyk@gmail.com');
  v_new_is_primary boolean := coalesce(new.is_primary_admin, false);
  v_changed_commission boolean := new.commission_override_pct is distinct from old.commission_override_pct;
  v_changed_restriction boolean := (
    coalesce(new.new_bookings_restricted, false) is distinct from coalesce(old.new_bookings_restricted, false)
    or coalesce(new.restriction_reason, '') is distinct from coalesce(old.restriction_reason, '')
    or new.restricted_at is distinct from old.restricted_at
  );
  v_changed_other_user_fields boolean := (
    new.role is distinct from old.role
    or new.status is distinct from old.status
    or new.can_host is distinct from old.can_host
    or new.is_tester is distinct from old.is_tester
    or new.full_name is distinct from old.full_name
    or new.email is distinct from old.email
    or new.phone is distinct from old.phone
    or new.city is distinct from old.city
    or new.about is distinct from old.about
    or new.activity is distinct from old.activity
  );
begin
  -- Trusted backend / service_role bypass
  if v_role = 'service_role' then
    return new;
  end if;

  if v_caller_uid is null then
    raise exception 'Authentication required to update profiles'
      using errcode = '42501';
  end if;

  -- Nobody from client context may ever toggle is_primary_admin
  if v_new_is_primary is distinct from coalesce(old.is_primary_admin, false) then
    raise exception 'Changing is_primary_admin is forbidden'
      using errcode = '42501';
  end if;

  -- Primary Admin account is strictly protected against demotion, blocking, or external modification
  if v_old_is_primary then
    if new.role is distinct from 'admin' or new.status is distinct from 'active' then
      raise exception 'Primary administrator account cannot be demoted or blocked'
        using errcode = '42501';
    end if;
    if new.admin_permissions is distinct from old.admin_permissions then
      raise exception 'Primary administrator permissions cannot be restricted'
        using errcode = '42501';
    end if;
    if not v_is_self then
      raise exception 'Cannot modify primary administrator profile'
        using errcode = '42501';
    end if;
    return new;
  end if;

  -- Primary Admin can appoint/demote/manage other admins, update admin_permissions, and manage all users
  if public.is_primary_admin() then
    if new.admin_permissions is not null then
      new.admin_permissions := public.normalize_admin_permissions_jsonb(new.admin_permissions);
    end if;
    return new;
  end if;

  -- Nobody except Primary Admin or service_role can ever modify admin_permissions (prevents self-escalation)
  if new.admin_permissions is distinct from old.admin_permissions then
    raise exception 'Only primary administrator can change administrator permissions'
      using errcode = '42501';
  end if;

  -- Appointed (non-primary) Admins
  if public.is_admin() then
    if new.role = 'admin' and old.role is distinct from 'admin' then
      raise exception 'Only primary administrator can appoint administrators'
        using errcode = '42501';
    end if;
    if old.role = 'admin' and not v_is_self then
      raise exception 'Only primary administrator can modify other administrators'
        using errcode = '42501';
    end if;
    if old.role = 'admin' and new.role is distinct from old.role then
      raise exception 'Only primary administrator can revoke administrator role'
        using errcode = '42501';
    end if;

    -- Self-edits by an appointed admin: block self-modifying privileged fields unless allowed
    if v_is_self then
      if new.status is distinct from old.status then
        raise exception 'Cannot modify own account status'
          using errcode = '42501';
      end if;
      if v_changed_commission and not public.admin_has_permission('commissions_finance') then
        raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
          using errcode = '42501';
      end if;
      return new;
    end if;

    -- Cross-user mutations by an appointed admin: enforce exact granular permissions
    if v_changed_commission and not public.admin_has_permission('commissions_finance') then
      raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
        using errcode = '42501';
    end if;

    if v_changed_restriction
       and not public.admin_has_permission('users_listings')
       and not public.admin_has_permission('commissions_finance') then
      raise exception 'Недостатньо прав для обмеження бронювань власника'
        using errcode = '42501';
    end if;

    if v_changed_other_user_fields and not public.admin_has_permission('users_listings') then
      raise exception 'Недостатньо прав: потрібен доступ до «Користувачі та оголошення»'
        using errcode = '42501';
    end if;

    return new;
  end if;

  -- Regular non-admin users: preserve existing self-upgrade rules (traveler <-> host only)
  if new.role = 'admin' and old.role is distinct from 'admin' then
    raise exception 'Cannot self-assign admin role'
      using errcode = '42501';
  end if;

  if new.role is distinct from old.role then
    if not (old.role = 'traveler' and new.role = 'host') then
      raise exception 'Direct role change is not allowed'
        using errcode = '42501';
    end if;
  end if;

  if new.status is distinct from old.status then
    raise exception 'Cannot modify own account status'
      using errcode = '42501';
  end if;

  if new.is_tester is distinct from old.is_tester then
    raise exception 'Cannot modify own tester status'
      using errcode = '42501';
  end if;

  if new.commission_override_pct is distinct from old.commission_override_pct then
    raise exception 'Cannot modify own commission override'
      using errcode = '42501';
  end if;

  if new.new_bookings_restricted is distinct from old.new_bookings_restricted then
    raise exception 'Cannot modify own booking restriction'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.prevent_profile_privilege_escalation() from public, anon, authenticated;

-- 5. Harden profile DELETE trigger with `users_listings` permission check
create or replace function public.protect_admin_profile_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_caller_uid uuid := auth.uid();
  v_target_is_primary boolean := coalesce(old.is_primary_admin, false)
    or (old.role = 'admin' and lower(coalesce(old.email, '')) = 'klapchyk@gmail.com');
begin
  if v_role = 'service_role' then
    return old;
  end if;

  if v_caller_uid is null then
    raise exception 'Authentication required to delete profiles'
      using errcode = '42501';
  end if;

  if v_target_is_primary then
    raise exception 'Primary administrator account cannot be deleted'
      using errcode = '42501';
  end if;

  if old.auth_user_id = v_caller_uid or old.id = v_caller_uid::text then
    raise exception 'Cannot delete currently active account'
      using errcode = '42501';
  end if;

  if old.role = 'admin' and not public.is_primary_admin() then
    raise exception 'Only primary administrator can delete other administrators'
      using errcode = '42501';
  end if;

  if not public.admin_has_permission('users_listings') then
    raise exception 'Недостатньо прав: потрібен доступ до «Користувачі та оголошення»'
      using errcode = '42501';
  end if;

  return old;
end;
$$;

revoke all on function public.protect_admin_profile_delete() from public, anon, authenticated;

-- 6. Primary Admin RPCs for appointing by email & updating granular permissions
create or replace function public.admin_manage_admin_role(
  p_target_profile_id text,
  p_make_admin boolean,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_uid uuid := auth.uid();
  v_caller_email text;
  v_target public.profiles%rowtype;
  v_has_listings boolean := false;
  v_next_role text;
  v_next_can_host boolean;
  v_next_permissions jsonb;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and (v_caller_uid is null or not public.is_primary_admin()) then
    raise exception 'Only primary administrator can manage administrator roles'
      using errcode = '42501';
  end if;

  select * into v_target
  from public.profiles
  where id = p_target_profile_id or auth_user_id::text = p_target_profile_id
  limit 1;

  if not found then
    raise exception 'Target user profile not found'
      using errcode = 'P0002';
  end if;

  if coalesce(v_target.is_primary_admin, false)
     or (v_target.role = 'admin' and lower(coalesce(v_target.email, '')) = 'klapchyk@gmail.com')
     or (v_caller_uid is not null and (v_target.auth_user_id = v_caller_uid or v_target.id = v_caller_uid::text)) then
    raise exception 'Cannot change role of primary administrator or own account'
      using errcode = '42501';
  end if;

  if p_make_admin then
    if v_target.status = 'blocked' then
      raise exception 'Unblock user before appointing as administrator'
        using errcode = '22023';
    end if;
    v_next_role := 'admin';
    v_next_can_host := true;
    v_next_permissions := coalesce(v_target.admin_permissions, public.normalize_admin_permissions_jsonb(null));
  else
    select exists (
      select 1
      from public.listings l
      where (l.host_id = v_target.id or l.host_auth_uid = v_target.auth_user_id)
        and l.status <> 'deleted'
        and l.deleted_at is null
    ) into v_has_listings;
    v_next_role := case when v_has_listings then 'host' else 'traveler' end;
    v_next_can_host := v_has_listings;
    v_next_permissions := null;
  end if;

  update public.profiles
  set
    role = v_next_role,
    can_host = v_next_can_host,
    admin_permissions = v_next_permissions,
    updated_at = now()
  where id = v_target.id;

  if v_caller_uid is not null then
    select email into v_caller_email
    from public.profiles
    where auth_user_id = v_caller_uid or id = v_caller_uid::text
    limit 1;
  end if;

  insert into public.admin_logs (
    id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result
  ) values (
    'au-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
    coalesce(v_caller_uid::text, 'service_role'),
    v_caller_uid,
    coalesce(v_caller_email, 'Головний адміністратор'),
    case when p_make_admin then 'Призначено адміністратора' else 'Знято роль адміністратора' end,
    'profile',
    coalesce(v_target.full_name, v_target.id) || ' (' || coalesce(v_target.email, '') || ')' ||
      case when nullif(trim(coalesce(p_reason, '')), '') is not null then ' — ' || trim(p_reason) else '' end,
    'success'
  );

  return jsonb_build_object(
    'ok', true,
    'profileId', v_target.id,
    'role', v_next_role,
    'canHost', v_next_can_host,
    'adminPermissions', v_next_permissions
  );
end;
$$;

revoke all on function public.admin_manage_admin_role(text, boolean, text) from public, anon;
grant execute on function public.admin_manage_admin_role(text, boolean, text) to authenticated, service_role;

create or replace function public.admin_appoint_by_email(
  p_email text,
  p_permissions jsonb default null,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_uid uuid := auth.uid();
  v_caller_email text;
  v_clean_email text := lower(trim(coalesce(p_email, '')));
  v_target public.profiles%rowtype;
  v_normalized_perms jsonb;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and (v_caller_uid is null or not public.is_primary_admin()) then
    raise exception 'Only primary administrator can appoint administrators by email'
      using errcode = '42501';
  end if;

  if v_clean_email = '' or position('@' in v_clean_email) < 2 then
    raise exception 'Вкажіть коректну email-адресу зареєстрованого користувача'
      using errcode = '22023';
  end if;

  v_normalized_perms := public.normalize_admin_permissions_jsonb(p_permissions);

  select * into v_target
  from public.profiles
  where lower(trim(coalesce(email, ''))) = v_clean_email
  limit 1;

  if not found then
    raise exception 'Користувача з email % не знайдено. Користувач має спочатку зареєструватися.', v_clean_email
      using errcode = 'P0002';
  end if;

  if coalesce(v_target.is_primary_admin, false)
     or lower(coalesce(v_target.email, '')) = 'klapchyk@gmail.com'
     or (v_caller_uid is not null and (v_target.auth_user_id = v_caller_uid or v_target.id = v_caller_uid::text)) then
    raise exception 'Cannot modify primary administrator or own account'
      using errcode = '42501';
  end if;

  if v_target.status = 'blocked' then
    raise exception 'Спочатку розблокуйте користувача перед призначенням адміністратором'
      using errcode = '22023';
  end if;

  update public.profiles
  set
    role = 'admin',
    can_host = true,
    admin_permissions = v_normalized_perms,
    updated_at = now()
  where id = v_target.id;

  if v_caller_uid is not null then
    select email into v_caller_email
    from public.profiles
    where auth_user_id = v_caller_uid or id = v_caller_uid::text
    limit 1;
  end if;

  insert into public.admin_logs (
    id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result, metadata
  ) values (
    'au-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
    coalesce(v_caller_uid::text, 'service_role'),
    v_caller_uid,
    coalesce(v_caller_email, 'Головний адміністратор'),
    'Призначено адміністратора за email',
    'profile',
    coalesce(v_target.full_name, v_target.id) || ' (' || coalesce(v_target.email, '') || ')' ||
      case when nullif(trim(coalesce(p_reason, '')), '') is not null then ' — ' || trim(p_reason) else '' end,
    'success',
    jsonb_build_object('admin_permissions', v_normalized_perms)
  );

  return jsonb_build_object(
    'ok', true,
    'profileId', v_target.id,
    'email', v_target.email,
    'role', 'admin',
    'canHost', true,
    'adminPermissions', v_normalized_perms
  );
end;
$$;

revoke all on function public.admin_appoint_by_email(text, jsonb, text) from public, anon;
grant execute on function public.admin_appoint_by_email(text, jsonb, text) to authenticated, service_role;

create or replace function public.admin_set_admin_permissions(
  p_target_profile_id text,
  p_permissions jsonb,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_uid uuid := auth.uid();
  v_caller_email text;
  v_target public.profiles%rowtype;
  v_normalized_perms jsonb;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and (v_caller_uid is null or not public.is_primary_admin()) then
    raise exception 'Only primary administrator can update administrator permissions'
      using errcode = '42501';
  end if;

  if p_permissions is null or jsonb_typeof(p_permissions) <> 'object' then
    raise exception 'Permissions object is required'
      using errcode = '22023';
  end if;

  v_normalized_perms := public.normalize_admin_permissions_jsonb(p_permissions);

  select * into v_target
  from public.profiles
  where id = p_target_profile_id or auth_user_id::text = p_target_profile_id
  limit 1;

  if not found then
    raise exception 'Target administrator profile not found'
      using errcode = 'P0002';
  end if;

  if coalesce(v_target.is_primary_admin, false)
     or lower(coalesce(v_target.email, '')) = 'klapchyk@gmail.com'
     or (v_caller_uid is not null and (v_target.auth_user_id = v_caller_uid or v_target.id = v_caller_uid::text)) then
    raise exception 'Cannot modify permissions of primary administrator or own account'
      using errcode = '42501';
  end if;

  if v_target.role <> 'admin' then
    raise exception 'Target user is not an administrator'
      using errcode = '22023';
  end if;

  update public.profiles
  set
    admin_permissions = v_normalized_perms,
    updated_at = now()
  where id = v_target.id;

  if v_caller_uid is not null then
    select email into v_caller_email
    from public.profiles
    where auth_user_id = v_caller_uid or id = v_caller_uid::text
    limit 1;
  end if;

  insert into public.admin_logs (
    id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result, metadata
  ) values (
    'au-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
    coalesce(v_caller_uid::text, 'service_role'),
    v_caller_uid,
    coalesce(v_caller_email, 'Головний адміністратор'),
    'Оновлено права доступу адміністратора',
    'profile',
    coalesce(v_target.full_name, v_target.id) || ' (' || coalesce(v_target.email, '') || ')' ||
      case when nullif(trim(coalesce(p_reason, '')), '') is not null then ' — ' || trim(p_reason) else '' end,
    'success',
    jsonb_build_object('admin_permissions', v_normalized_perms)
  );

  return jsonb_build_object(
    'ok', true,
    'profileId', v_target.id,
    'adminPermissions', v_normalized_perms
  );
end;
$$;

revoke all on function public.admin_set_admin_permissions(text, jsonb, text) from public, anon;
grant execute on function public.admin_set_admin_permissions(text, jsonb, text) to authenticated, service_role;

-- 7. Field-level PostgreSQL trigger on `public.platform_settings`
--    Strictly enforces separation between:
--      - `banking_requisites`
--      - `commissions_finance`
--      - `site_settings`
create or replace function public.trg_platform_settings_enforce_permissions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old_req jsonb := coalesce(case when tg_op = 'UPDATE' then old.operator_requisites else '{}'::jsonb end, '{}'::jsonb);
  v_new_req jsonb := coalesce(new.operator_requisites, '{}'::jsonb);
  v_req_key text;
  v_banking_changed boolean := false;
  v_commissions_changed boolean := false;
  v_site_changed boolean := false;
begin
  if coalesce(auth.role(), '') = 'service_role' or public.is_primary_admin() then
    return new;
  end if;

  if not public.is_admin() then
    raise exception 'Тільки активний адміністратор може змінювати налаштування платформи'
      using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    if not public.admin_has_permission('site_settings') then
      raise exception 'Недостатньо прав: потрібен доступ до «Налаштування сайту»'
        using errcode = '42501';
    end if;
    return new;
  end if;

  -- Check top-level Banking & payment requisite columns
  if new.host_commission_online_pay_enabled is distinct from old.host_commission_online_pay_enabled then
    v_banking_changed := true;
  end if;

  -- Check top-level Commission & financial settings columns
  if new.commission_pct is distinct from old.commission_pct
     or new.provider_fee_pct is distinct from old.provider_fee_pct
     or new.category_commissions is distinct from old.category_commissions
     or new.commission_due_days is distinct from old.commission_due_days
     or new.overdue_restriction_days is distinct from old.overdue_restriction_days
     or new.stay_confirmation_window_days is distinct from old.stay_confirmation_window_days then
    v_commissions_changed := true;
  end if;

  -- Check top-level Site settings columns
  if new.platform_name is distinct from old.platform_name
     or new.support_email is distinct from old.support_email
     or new.default_currency is distinct from old.default_currency
     or new.premoderation is distinct from old.premoderation
     or new.min_photos is distinct from old.min_photos
     or new.max_photos is distinct from old.max_photos
     or new.min_description is distinct from old.min_description
     or new.moderation_sla_hours is distinct from old.moderation_sla_hours
     or new.auto_flag_complaints is distinct from old.auto_flag_complaints
     or new.notify_new_listing is distinct from old.notify_new_listing
     or new.notify_complaint is distinct from old.notify_complaint
     or new.notify_payout is distinct from old.notify_payout
     or new.notify_digest is distinct from old.notify_digest
     or new.show_demo_listings is distinct from old.show_demo_listings
     or new.test_mode_enabled is distinct from old.test_mode_enabled
     or new.live_payments_enabled is distinct from old.live_payments_enabled
     or new.disabled_categories is distinct from old.disabled_categories
     or new.regions is distinct from old.regions
     or new.legal_docs is distinct from old.legal_docs then
    v_site_changed := true;
  end if;

  -- Inspect JSONB keys inside operator_requisites so banking card/IBAN and site legal identity are strictly isolated
  if v_new_req is distinct from v_old_req then
    for v_req_key in
      select distinct k
      from (
        select jsonb_object_keys(v_old_req) as k
        union
        select jsonb_object_keys(v_new_req) as k
      ) all_keys
    loop
      if (v_old_req -> v_req_key) is distinct from (v_new_req -> v_req_key) then
        if v_req_key in (
          'operatorIban',
          'operatorBankCard',
          'operatorCardHolder',
          'operatorBankName',
          'operatorMfo',
          'operatorPaymentPurposeTemplate',
          'operatorPaymentChannels',
          'operatorActivePaymentMethod',
          'operatorPaymentNote',
          'operatorCommissionPaymentUrl'
        ) then
          v_banking_changed := true;
        else
          v_site_changed := true;
        end if;
      end if;
    end loop;
  end if;

  if v_banking_changed and not public.admin_has_permission('banking_requisites') then
    raise exception 'Недостатньо прав: потрібен доступ до «Банківські картки та платіжні реквізити»'
      using errcode = '42501';
  end if;

  if v_commissions_changed and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
      using errcode = '42501';
  end if;

  if v_site_changed and not public.admin_has_permission('site_settings') then
    raise exception 'Недостатньо прав: потрібен доступ до «Налаштування сайту»'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.trg_platform_settings_enforce_permissions() from public, anon, authenticated;

drop trigger if exists trg_platform_settings_enforce_permissions on public.platform_settings;
create trigger trg_platform_settings_enforce_permissions
  before insert or update on public.platform_settings
  for each row
  execute function public.trg_platform_settings_enforce_permissions();

-- 8. Field-level trigger on `public.listings` for non-owner admin updates
--    Separates listing moderation/editing (`users_listings`) from per-listing commission override (`commissions_finance`)
create or replace function public.trg_listings_enforce_admin_permissions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_owner boolean := false;
  v_comm_changed boolean := new.commission_override_pct is distinct from old.commission_override_pct;
  v_other_changed boolean := (
    to_jsonb(new) - array['commission_override_pct', 'updated_at']
    is distinct from
    to_jsonb(old) - array['commission_override_pct', 'updated_at']
  );
begin
  if coalesce(auth.role(), '') = 'service_role' or public.is_primary_admin() then
    return new;
  end if;

  if v_uid is not null then
    v_is_owner := (
      old.host_auth_uid = v_uid
      or exists (
        select 1
        from public.profiles p
        where p.id = old.host_id
          and p.auth_user_id = v_uid
          and p.status = 'active'
      )
    );
  end if;

  -- Own listings managed by their host are governed by normal host rules
  if v_is_owner then
    if v_comm_changed and not public.admin_has_permission('commissions_finance') then
      raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
        using errcode = '42501';
    end if;
    return new;
  end if;

  -- Non-owner admin edits
  if v_comm_changed and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
      using errcode = '42501';
  end if;

  if v_other_changed and not public.admin_has_permission('users_listings') then
    raise exception 'Недостатньо прав: потрібен доступ до «Користувачі та оголошення»'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.trg_listings_enforce_admin_permissions() from public, anon, authenticated;

drop trigger if exists trg_listings_enforce_admin_permissions on public.listings;
create trigger trg_listings_enforce_admin_permissions
  before update on public.listings
  for each row
  execute function public.trg_listings_enforce_admin_permissions();

-- 9. Update RLS policies across admin-managed tables to enforce granular permissions

-- 9a. platform_settings: admin write requires at least one relevant permission (exact fields checked by trigger)
drop policy if exists "platform_settings_admin_write" on public.platform_settings;
create policy "platform_settings_admin_write" on public.platform_settings
  for all
  to authenticated
  using (
    public.admin_has_permission('site_settings')
    or public.admin_has_permission('commissions_finance')
    or public.admin_has_permission('banking_requisites')
  )
  with check (
    public.admin_has_permission('site_settings')
    or public.admin_has_permission('commissions_finance')
    or public.admin_has_permission('banking_requisites')
  );

-- 9b. legal_document_versions: admin insert requires `site_settings`
drop policy if exists "legal_doc_versions_admin_insert" on public.legal_document_versions;
create policy "legal_doc_versions_admin_insert" on public.legal_document_versions
  for insert
  to authenticated
  with check (public.admin_has_permission('site_settings'));

-- 9c. profiles: admin cross-user UPDATE requires `users_listings` or `commissions_finance` (exact columns enforced by trigger)
drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
  for update
  to authenticated
  using (
    auth_user_id = auth.uid()
    or public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
  )
  with check (
    auth_user_id = auth.uid()
    or public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
  );

-- 9d. listings: admin UPDATE requires `users_listings` or `commissions_finance` (exact fields enforced by trigger);
--     admin DELETE requires `users_listings`
drop policy if exists listings_host_or_admin_update on public.listings;
create policy listings_host_or_admin_update
  on public.listings
  for update
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
    or (
      auth.uid() is not null
      and (
        host_auth_uid = auth.uid()
        or exists (
          select 1
          from public.profiles p
          where p.id = listings.host_id
            and p.auth_user_id = auth.uid()
            and p.status = 'active'
        )
      )
      and is_demo = false
      and deleted_at is null
      and status <> 'deleted'
    )
  )
  with check (
    public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
    or (
      auth.uid() is not null
      and (
        host_auth_uid = auth.uid()
        or exists (
          select 1
          from public.profiles p
          where p.id = listings.host_id
            and p.auth_user_id = auth.uid()
            and p.status = 'active'
        )
      )
      and is_demo = false
      and status in ('draft', 'pending', 'moderation', 'published', 'paused', 'archived')
      and deleted_at is null
    )
  );

drop policy if exists "listings_host_or_admin_delete" on public.listings;
create policy "listings_host_or_admin_delete" on public.listings
  for delete
  to authenticated
  using (
    host_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
  );

-- 9e. listing_photos, listing_amenities, reviews, support_requests: admin writes require `users_listings`
drop policy if exists "listing_photos_write_owner_or_admin" on public.listing_photos;
create policy "listing_photos_write_owner_or_admin" on public.listing_photos
  for all
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.host_auth_uid = auth.uid()
    )
  )
  with check (
    public.admin_has_permission('users_listings')
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.host_auth_uid = auth.uid()
    )
  );

drop policy if exists "listing_amenities_write_owner_or_admin" on public.listing_amenities;
create policy "listing_amenities_write_owner_or_admin" on public.listing_amenities
  for all
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.host_auth_uid = auth.uid()
    )
  )
  with check (
    public.admin_has_permission('users_listings')
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.host_auth_uid = auth.uid()
    )
  );

drop policy if exists "reviews_update_host_reply_or_admin" on public.reviews;
create policy "reviews_update_host_reply_or_admin" on public.reviews
  for update
  to authenticated
  using (
    host_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
  )
  with check (
    host_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
  );

drop policy if exists "support_requests_update_own_or_admin" on public.support_requests;
create policy "support_requests_update_own_or_admin" on public.support_requests
  for update
  to authenticated
  using (
    user_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
  )
  with check (
    user_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
  );

-- 9f. Financial & commission tables: strictly `commissions_finance` for admin access
drop policy if exists "commission_entries_host_or_admin_read" on public.commission_entries;
create policy "commission_entries_host_or_admin_read" on public.commission_entries
  for select
  to authenticated
  using (
    host_auth_uid = auth.uid()
    or public.admin_has_permission('commissions_finance')
  );

drop policy if exists "commission_entries_admin_write" on public.commission_entries;
create policy "commission_entries_admin_write" on public.commission_entries
  for all
  to authenticated
  using (public.admin_has_permission('commissions_finance'))
  with check (public.admin_has_permission('commissions_finance'));

drop policy if exists "commission_payments_host_or_admin_read" on public.commission_payments;
create policy "commission_payments_host_or_admin_read" on public.commission_payments
  for select
  to authenticated
  using (
    host_auth_uid = auth.uid()
    or public.admin_has_permission('commissions_finance')
  );

drop policy if exists "commission_payments_admin_insert" on public.commission_payments;
create policy "commission_payments_admin_insert" on public.commission_payments
  for insert
  to authenticated
  with check (public.admin_has_permission('commissions_finance'));

drop policy if exists "commission_rate_history_admin_insert" on public.commission_rate_history;
create policy "commission_rate_history_admin_insert" on public.commission_rate_history
  for insert
  to authenticated
  with check (public.admin_has_permission('commissions_finance'));

drop policy if exists "commission_batches_select_owner_or_admin" on public.commission_payment_batches;
create policy "commission_batches_select_owner_or_admin" on public.commission_payment_batches
  for select
  to authenticated
  using (
    public.admin_has_permission('commissions_finance')
    or host_auth_uid = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = commission_payment_batches.host_id
        and p.auth_user_id = auth.uid()
    )
  );

drop policy if exists "commission_batch_items_select_owner_or_admin" on public.commission_payment_batch_items;
create policy "commission_batch_items_select_owner_or_admin" on public.commission_payment_batch_items
  for select
  to authenticated
  using (
    public.admin_has_permission('commissions_finance')
    or exists (
      select 1 from public.commission_payment_batches b
      where b.id = commission_payment_batch_items.batch_id
        and (
          b.host_auth_uid = auth.uid()
          or exists (
            select 1 from public.profiles p
            where p.id = b.host_id and p.auth_user_id = auth.uid()
          )
        )
    )
  );

drop policy if exists "payments_read_party_or_admin" on public.payments;
create policy "payments_read_party_or_admin" on public.payments
  for select
  to authenticated
  using (
    traveler_auth_uid = auth.uid()
    or host_auth_uid = auth.uid()
    or public.admin_has_permission('commissions_finance')
  );

drop policy if exists "payments_admin_write" on public.payments;
create policy "payments_admin_write" on public.payments
  for all
  to authenticated
  using (public.admin_has_permission('commissions_finance'))
  with check (public.admin_has_permission('commissions_finance'));

drop policy if exists "payment_transactions_read_admin" on public.payment_transactions;
create policy "payment_transactions_read_admin" on public.payment_transactions
  for select
  to authenticated
  using (public.admin_has_permission('commissions_finance'));

drop policy if exists "payment_transactions_admin_write" on public.payment_transactions;
create policy "payment_transactions_admin_write" on public.payment_transactions
  for all
  to authenticated
  using (public.admin_has_permission('commissions_finance'))
  with check (public.admin_has_permission('commissions_finance'));

drop policy if exists "owner_payouts_read_host_or_admin" on public.owner_payouts;
create policy "owner_payouts_read_host_or_admin" on public.owner_payouts
  for select
  to authenticated
  using (
    host_auth_uid = auth.uid()
    or public.admin_has_permission('commissions_finance')
  );

drop policy if exists "owner_payouts_update_admin" on public.owner_payouts;
create policy "owner_payouts_update_admin" on public.owner_payouts
  for update
  to authenticated
  using (public.admin_has_permission('commissions_finance'))
  with check (public.admin_has_permission('commissions_finance'));

drop policy if exists "platform_commissions_admin_write" on public.platform_commissions;
create policy "platform_commissions_admin_write" on public.platform_commissions
  for all
  to authenticated
  using (public.admin_has_permission('commissions_finance'))
  with check (public.admin_has_permission('commissions_finance'));

-- 10. Update admin SECURITY DEFINER RPCs to check granular `public.admin_has_permission(...)`

-- 10a. admin_delete_listing_safe -> requires `users_listings`
create or replace function public.admin_delete_listing_safe(
  p_listing_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_listing record;
  v_active_real_bookings integer := 0;
  v_deleted_bookings integer := 0;
  v_deleted_payments integer := 0;
  v_deleted_comm_entries integer := 0;
  v_deleted_comm_payments integer := 0;
  v_actor_name text := 'Адміністратор';
  v_actor_id text := coalesce(auth.uid()::text, 'admin');
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('users_listings') then
    raise exception 'Недостатньо прав: потрібен доступ до «Користувачі та оголошення»'
      using errcode = '42501';
  end if;

  if p_listing_id is null or btrim(p_listing_id) = '' then
    raise exception 'Не вказано ідентифікатор об''єкта'
      using errcode = '22023';
  end if;

  select id, title, host_id, status, coalesce(is_demo, false) as is_demo
  into v_listing
  from public.listings
  where id = p_listing_id
  for update;

  if not found then
    raise exception 'Об''єкт із таким ідентифікатором не знайдено'
      using errcode = 'P0002';
  end if;

  if not v_listing.is_demo then
    select count(*)
    into v_active_real_bookings
    from public.bookings b
    where b.listing_id = p_listing_id
      and b.status in ('pending', 'confirmed', 'checked_in', 'awaiting_stay_confirmation')
      and coalesce(b.is_test, false) = false;

    if v_active_real_bookings > 0 then
      raise exception 'Неможливо видалити об''єкт із активними реальними бронюваннями (% шт.). Спочатку завершіть або скасуйте їх.',
        v_active_real_bookings
        using errcode = '23503';
    end if;
  end if;

  if auth.uid() is not null then
    select coalesce(nullif(btrim(full_name), ''), email, 'Адміністратор'), id
    into v_actor_name, v_actor_id
    from public.profiles
    where auth_user_id = auth.uid() or id = auth.uid()::text
    limit 1;
  end if;

  if to_regclass('public.commission_payments') is not null then
    delete from public.commission_payments
    where booking_id in (select id from public.bookings where listing_id = p_listing_id);
    get diagnostics v_deleted_comm_payments = row_count;
  end if;

  if to_regclass('public.commission_entries') is not null then
    delete from public.commission_entries
    where listing_id = p_listing_id
       or booking_id in (select id from public.bookings where listing_id = p_listing_id);
    get diagnostics v_deleted_comm_entries = row_count;
  end if;

  delete from public.payments
  where listing_id = p_listing_id
     or booking_id in (select id from public.bookings where listing_id = p_listing_id);
  get diagnostics v_deleted_payments = row_count;

  delete from public.bookings
  where listing_id = p_listing_id;
  get diagnostics v_deleted_bookings = row_count;

  delete from public.listings
  where id = p_listing_id;

  insert into public.admin_logs (
    id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result, metadata
  ) values (
    'au-del-' || replace(gen_random_uuid()::text, '-', ''),
    coalesce(v_actor_id, auth.uid()::text, 'admin'),
    auth.uid(),
    coalesce(v_actor_name, 'Адміністратор'),
    'Видалив об''єкт',
    'listing',
    p_listing_id,
    'success',
    jsonb_build_object(
      'title', v_listing.title,
      'host_id', v_listing.host_id,
      'was_demo', v_listing.is_demo,
      'deleted_bookings', v_deleted_bookings,
      'deleted_payments', v_deleted_payments,
      'deleted_commission_entries', v_deleted_comm_entries,
      'deleted_commission_payments', v_deleted_comm_payments
    )
  );

  return jsonb_build_object(
    'ok', true,
    'deleted_listing_id', p_listing_id,
    'deleted_bookings', v_deleted_bookings,
    'deleted_payments', v_deleted_payments,
    'deleted_commission_entries', v_deleted_comm_entries,
    'deleted_commission_payments', v_deleted_comm_payments
  );
end;
$$;

revoke all on function public.admin_delete_listing_safe(text) from public, anon;
grant execute on function public.admin_delete_listing_safe(text) to authenticated, service_role;

-- 10b. cleanup_test_data_atomic -> requires `site_settings`
create or replace function public.cleanup_test_data_atomic()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tx_deleted integer := 0;
  v_payments_deleted integer := 0;
  v_bookings_deleted integer := 0;
  v_notifications_deleted integer := 0;
  v_listings_deleted integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('site_settings') then
    raise exception 'Недостатньо прав: потрібен доступ до «Налаштування сайту»'
      using errcode = '42501';
  end if;

  delete from public.payment_transactions
  where is_test = true
     or booking_id in (select id from public.bookings where is_test = true)
     or payment_id in (select id from public.payments where is_test = true);
  get diagnostics v_tx_deleted = row_count;

  delete from public.payments
  where is_test = true
     or booking_id in (select id from public.bookings where is_test = true);
  get diagnostics v_payments_deleted = row_count;

  delete from public.availability
  where booking_id in (select id from public.bookings where is_test = true);

  delete from public.bookings
  where is_test = true;
  get diagnostics v_bookings_deleted = row_count;

  delete from public.notifications
  where is_test = true;
  get diagnostics v_notifications_deleted = row_count;

  delete from public.listings
  where is_test = true;
  get diagnostics v_listings_deleted = row_count;

  return jsonb_build_object(
    'ok', true,
    'deleted', jsonb_build_object(
      'payment_transactions', v_tx_deleted,
      'payments', v_payments_deleted,
      'bookings', v_bookings_deleted,
      'notifications', v_notifications_deleted,
      'listings', v_listings_deleted
    )
  );
end;
$$;

revoke all on function public.cleanup_test_data_atomic() from public, anon;
grant execute on function public.cleanup_test_data_atomic() to authenticated, service_role;

-- 10c. record_commission_payment_atomic -> requires `commissions_finance`
create or replace function public.record_commission_payment_atomic(
  p_commission_entry_id text,
  p_amount numeric,
  p_payment_date date,
  p_reference text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor public.profiles%rowtype;
  v_entry public.commission_entries%rowtype;
  v_updated public.commission_entries%rowtype;
  v_payment public.commission_payments%rowtype;
  v_new_paid numeric(12, 2);
  v_remaining numeric(12, 2);
  v_next_status text;
  v_actor_name text;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
      using errcode = '42501';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Сума переказу комісії має бути більшою за 0' using errcode = '22023';
  end if;

  if length(trim(coalesce(p_reference, ''))) < 3 then
    raise exception 'Вкажіть номер платіжного документа або референс банківського переказу' using errcode = '22023';
  end if;

  select * into v_entry from public.commission_entries where id = p_commission_entry_id for update;
  if not found then
    raise exception 'Запис нарахування комісії не знайдено' using errcode = 'P0002';
  end if;

  if v_entry.status in ('paid', 'waived') then
    raise exception 'Цю комісію вже повністю сплачено або списано' using errcode = '22023';
  end if;

  v_remaining := round(v_entry.commission_amount - v_entry.paid_amount, 2);
  if p_amount > v_remaining then
    raise exception 'Сума % перевищує залишок боргу %', p_amount, v_remaining using errcode = '22023';
  end if;

  if v_uid is not null then
    select * into v_actor from public.profiles where auth_user_id = v_uid limit 1;
  end if;
  v_actor_name := coalesce(nullif(v_actor.full_name, ''), nullif(v_actor.email, ''), 'Адміністратор');

  insert into public.commission_payments (
    id, commission_entry_id, booking_id, host_id, host_auth_uid,
    amount, currency, payment_date, reference, note, recorded_by, recorded_by_uid
  )
  values (
    'CP-' || to_char(now(), 'YYYYMMDDHH24MISSMS') || '-' || substr(md5(random()::text), 1, 4),
    v_entry.id, v_entry.booking_id, v_entry.host_id, v_entry.host_auth_uid,
    round(p_amount, 2), v_entry.currency, coalesce(p_payment_date, current_date),
    trim(p_reference), trim(coalesce(p_note, '')), v_actor_name, v_uid
  )
  returning * into v_payment;

  v_new_paid := round(v_entry.paid_amount + p_amount, 2);
  v_next_status := case
    when v_new_paid >= v_entry.commission_amount then 'paid'
    when now() > v_entry.due_at then 'overdue'
    else 'partially_paid'
  end;

  update public.commission_entries
  set paid_amount = v_new_paid,
      status = v_next_status,
      paid_at = case when v_next_status = 'paid' then now() else paid_at end,
      updated_at = now()
  where id = v_entry.id
  returning * into v_updated;

  insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
  values (
    'au-' || to_char(now(), 'YYYYMMDDHH24MISSMS') || '-' || substr(md5(random()::text), 1, 4),
    coalesce(v_actor.id, 'admin'), v_uid, v_actor_name,
    'Підтверджено отримання комісії ' || round(p_amount, 2)::text || ' ' || v_entry.currency || ' (' || trim(p_reference) || ')',
    'commission_entry', v_entry.id, 'success'
  );

  return jsonb_build_object(
    'entry', to_jsonb(v_updated),
    'payment', to_jsonb(v_payment)
  );
end;
$$;

revoke all on function public.record_commission_payment_atomic(text, numeric, date, text, text) from public, anon;
grant execute on function public.record_commission_payment_atomic(text, numeric, date, text, text) to authenticated, service_role;

-- 10d. adjust_commission_entry_atomic -> requires `commissions_finance`
create or replace function public.adjust_commission_entry_atomic(
  p_commission_entry_id text,
  p_new_amount numeric,
  p_reason text
)
returns public.commission_entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor public.profiles%rowtype;
  v_entry public.commission_entries%rowtype;
  v_updated public.commission_entries%rowtype;
  v_actor_name text;
  v_new_amount numeric(12, 2);
  v_next_status text;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
      using errcode = '42501';
  end if;

  if length(trim(coalesce(p_reason, ''))) < 5 then
    raise exception 'Вкажіть обов''язкову причину коригування комісії (щонайменше 5 символів)' using errcode = '22023';
  end if;

  if p_new_amount is null or p_new_amount < 0 then
    raise exception 'Нова сума комісії не може бути від''ємною' using errcode = '22023';
  end if;

  select * into v_entry from public.commission_entries where id = p_commission_entry_id for update;
  if not found then
    raise exception 'Запис нарахування комісії не знайдено' using errcode = 'P0002';
  end if;

  v_new_amount := round(p_new_amount, 2);
  if v_new_amount < v_entry.paid_amount then
    raise exception 'Нова сума не може бути меншою за вже отриману суму %', v_entry.paid_amount using errcode = '22023';
  end if;

  if v_uid is not null then
    select * into v_actor from public.profiles where auth_user_id = v_uid limit 1;
  end if;
  v_actor_name := coalesce(nullif(v_actor.full_name, ''), nullif(v_actor.email, ''), 'Адміністратор');

  v_next_status := case
    when v_new_amount = 0 then 'waived'
    when v_entry.paid_amount >= v_new_amount then 'paid'
    else 'adjusted'
  end;

  update public.commission_entries
  set commission_amount = v_new_amount,
      status = v_next_status,
      adjustment_reason = trim(p_reason),
      adjusted_by = v_actor_name,
      paid_at = case when v_next_status = 'paid' then coalesce(paid_at, now()) else paid_at end,
      updated_at = now()
  where id = v_entry.id
  returning * into v_updated;

  insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
  values (
    'au-' || to_char(now(), 'YYYYMMDDHH24MISSMS') || '-' || substr(md5(random()::text), 1, 4),
    coalesce(v_actor.id, 'admin'), v_uid, v_actor_name,
    'Скориговано комісію з ' || v_entry.commission_amount::text || ' на ' || v_new_amount::text || ' (' || trim(p_reason) || ')',
    'commission_entry', v_entry.id, 'success'
  );

  return v_updated;
end;
$$;

revoke all on function public.adjust_commission_entry_atomic(text, numeric, text) from public, anon;
grant execute on function public.adjust_commission_entry_atomic(text, numeric, text) to authenticated, service_role;

-- 10e. set_host_commission_override_atomic -> requires `commissions_finance`
create or replace function public.set_host_commission_override_atomic(
  p_host_id text,
  p_pct numeric,
  p_reason text default ''
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor public.profiles%rowtype;
  v_host public.profiles%rowtype;
  v_updated public.profiles%rowtype;
  v_actor_name text;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
      using errcode = '42501';
  end if;

  if p_pct is not null and (p_pct < 0 or p_pct > 50) then
    raise exception 'Комісія власника повинна бути від 0%% до 50%%' using errcode = '22023';
  end if;

  select * into v_host from public.profiles where id = p_host_id for update;
  if not found then
    raise exception 'Власника не знайдено' using errcode = 'P0002';
  end if;

  if v_uid is not null then
    select * into v_actor from public.profiles where auth_user_id = v_uid limit 1;
  end if;
  v_actor_name := coalesce(nullif(v_actor.full_name, ''), nullif(v_actor.email, ''), 'Адміністратор');

  update public.profiles
  set commission_override_pct = case when p_pct is null then null else round(p_pct, 2) end,
      updated_at = now()
  where id = p_host_id
  returning * into v_updated;

  insert into public.commission_rate_history (
    id, scope, target_id, target_label, previous_pct, new_pct, reason, changed_by, changed_by_uid
  )
  values (
    'crh-' || to_char(now(), 'YYYYMMDDHH24MISSMS') || '-' || substr(md5(random()::text), 1, 4),
    'host', v_host.id, coalesce(nullif(v_host.full_name, ''), v_host.email, v_host.id),
    v_host.commission_override_pct,
    case when p_pct is null then null else round(p_pct, 2) end,
    trim(coalesce(p_reason, 'Застосовується лише до майбутніх бронювань')),
    v_actor_name, v_uid
  );

  return v_updated;
end;
$$;

revoke all on function public.set_host_commission_override_atomic(text, numeric, text) from public, anon;
grant execute on function public.set_host_commission_override_atomic(text, numeric, text) to authenticated, service_role;

-- 10f. set_host_booking_restriction_atomic -> requires `users_listings` or `commissions_finance`
create or replace function public.set_host_booking_restriction_atomic(
  p_host_id text,
  p_restricted boolean,
  p_reason text default ''
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor public.profiles%rowtype;
  v_updated public.profiles%rowtype;
  v_actor_name text;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('users_listings')
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав для обмеження нових бронювань власника'
      using errcode = '42501';
  end if;

  if v_uid is not null then
    select * into v_actor from public.profiles where auth_user_id = v_uid limit 1;
  end if;
  v_actor_name := coalesce(nullif(v_actor.full_name, ''), nullif(v_actor.email, ''), 'Адміністратор');

  update public.profiles
  set new_bookings_restricted = coalesce(p_restricted, false),
      restriction_reason = case when coalesce(p_restricted, false) then trim(coalesce(p_reason, 'Прострочена заборгованість за комісією')) else '' end,
      restricted_at = case when coalesce(p_restricted, false) then now() else null end,
      updated_at = now()
  where id = p_host_id
  returning * into v_updated;

  if not found then
    raise exception 'Власника не знайдено' using errcode = 'P0002';
  end if;

  insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
  values (
    'au-' || to_char(now(), 'YYYYMMDDHH24MISSMS') || '-' || substr(md5(random()::text), 1, 4),
    coalesce(v_actor.id, 'admin'), v_uid, v_actor_name,
    case when p_restricted then 'Обмежено прийом нових бронювань власника' else 'Знято обмеження на нові бронювання власника' end,
    'profile', p_host_id, 'success'
  );

  return v_updated;
end;
$$;

revoke all on function public.set_host_booking_restriction_atomic(text, boolean, text) from public, anon;
grant execute on function public.set_host_booking_restriction_atomic(text, boolean, text) to authenticated, service_role;

-- 10g. approve_commission_payment_batch_atomic & reject_commission_payment_batch_atomic -> require `commissions_finance`
create or replace function public.approve_commission_payment_batch_atomic(
  p_batch_id text,
  p_admin_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_batch public.commission_payment_batches%rowtype;
  v_item record;
  v_entry public.commission_entries%rowtype;
  v_remaining numeric(12, 2);
  v_new_paid numeric(12, 2);
  v_new_status text;
  v_payment_id text;
  v_actor_id text := 'admin';
  v_actor_name text := 'Адміністратор';
  v_payment_ids text[] := array[]::text[];
  v_note text;
  v_items_count integer := 0;
  v_items_sum numeric(12, 2) := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
      using errcode = '42501';
  end if;

  select * into v_batch
  from public.commission_payment_batches
  where id = p_batch_id
  for update;

  if not found then
    raise exception 'Commission payment batch % not found', p_batch_id using errcode = 'P0002';
  end if;

  if v_batch.status <> 'pending_review' then
    raise exception 'Commission payment batch % has already been processed (status=%)', p_batch_id, v_batch.status
      using errcode = '22023';
  end if;

  select count(*), coalesce(round(sum(allocated_amount), 2), 0)
  into v_items_count, v_items_sum
  from public.commission_payment_batch_items
  where batch_id = p_batch_id;

  if v_items_count = 0 then
    raise exception 'Commission payment batch % has no allocated items', p_batch_id using errcode = '23514';
  end if;

  if v_items_sum <> round(v_batch.total_amount, 2) then
    raise exception 'Batch allocation sum (%) does not match batch total_amount (%)', v_items_sum, v_batch.total_amount
      using errcode = '23514';
  end if;

  if v_uid is not null then
    select
      coalesce(nullif(trim(id), ''), v_uid::text),
      coalesce(nullif(trim(full_name), ''), nullif(trim(email), ''), 'Адміністратор')
    into v_actor_id, v_actor_name
    from public.profiles
    where auth_user_id = v_uid
    limit 1;
    if not found then
      v_actor_id := v_uid::text;
      v_actor_name := 'Адміністратор';
    end if;
  end if;
  v_actor_id := coalesce(nullif(trim(v_actor_id), ''), 'admin');
  v_actor_name := coalesce(nullif(trim(v_actor_name), ''), 'Адміністратор');

  v_note := trim(concat_ws(' · ', nullif(v_batch.note, ''), nullif(trim(coalesce(p_admin_note, '')), '')));
  if v_note = '' then
    v_note := case
      when v_batch.payment_method = 'card_transfer' then 'Зведений переказ комісії на картку'
      when v_batch.payment_method = 'hosted_link' then 'Зведена онлайн-оплата комісії'
      else 'Зведений банківський переказ комісії (IBAN)'
    end;
  end if;

  for v_item in
    select *
    from public.commission_payment_batch_items
    where batch_id = p_batch_id
    order by commission_entry_id asc, id asc
    for update
  loop
    if v_item.payment_id is not null then
      raise exception 'Batch item % already linked to payment %', v_item.id, v_item.payment_id using errcode = '23505';
    end if;

    select * into v_entry
    from public.commission_entries
    where id = v_item.commission_entry_id
    for update;

    if not found then
      raise exception 'Covered commission entry % not found', v_item.commission_entry_id using errcode = 'P0002';
    end if;
    if v_entry.host_id <> v_batch.host_id then
      raise exception 'Commission entry % does not belong to batch host %', v_entry.id, v_batch.host_id using errcode = '23514';
    end if;
    if v_entry.booking_id <> v_item.booking_id then
      raise exception 'Batch item booking mismatch for commission entry %', v_entry.id using errcode = '23514';
    end if;
    if coalesce(v_entry.currency, 'UAH') <> v_batch.currency then
      raise exception 'Currency mismatch between batch (%) and entry % (%)', v_batch.currency, v_entry.id, v_entry.currency
        using errcode = '23514';
    end if;
    if v_entry.status in ('paid', 'waived', 'disputed') then
      raise exception 'Commission entry % is already closed or disputed and cannot be paid', v_entry.id using errcode = '22023';
    end if;
    if exists (
      select 1 from public.commission_payments cp
      where cp.commission_entry_id = v_entry.id
        and lower(trim(cp.reference)) = lower(trim(v_batch.reference))
    ) then
      raise exception 'Payment reference "%" already recorded for entry %', v_batch.reference, v_entry.id using errcode = '23505';
    end if;

    v_remaining := greatest(0, round(coalesce(v_entry.commission_amount, 0) - coalesce(v_entry.paid_amount, 0), 2));
    if v_item.allocated_amount > v_remaining then
      raise exception 'Allocated amount (%) exceeds remaining balance (%) for entry %', v_item.allocated_amount, v_remaining, v_entry.id
        using errcode = '22023';
    end if;

    v_payment_id := 'CP-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 6);

    insert into public.commission_payments (
      id, commission_entry_id, booking_id, host_id, host_auth_uid,
      amount, currency, payment_date, reference, note, recorded_by, recorded_by_uid
    ) values (
      v_payment_id, v_entry.id, v_entry.booking_id, v_entry.host_id, v_entry.host_auth_uid,
      round(v_item.allocated_amount, 2), coalesce(v_entry.currency, 'UAH'),
      v_batch.payment_date, v_batch.reference, v_note, v_actor_name, v_uid
    );

    v_new_paid := round(coalesce(v_entry.paid_amount, 0) + v_item.allocated_amount, 2);
    v_new_status := case
      when v_new_paid >= coalesce(v_entry.commission_amount, 0) then 'paid'
      when now() > v_entry.due_at then 'overdue'
      else 'partially_paid'
    end;

    update public.commission_entries
    set paid_amount = v_new_paid,
        status = v_new_status,
        paid_at = case when v_new_status = 'paid' then now() else paid_at end,
        updated_at = now()
    where id = v_entry.id;

    update public.commission_payment_batch_items
    set payment_id = v_payment_id
    where id = v_item.id;

    v_payment_ids := array_append(v_payment_ids, v_payment_id);
  end loop;

  update public.commission_payment_batches
  set status = 'approved',
      reviewed_by = v_actor_name,
      reviewed_by_auth_uid = v_uid,
      reviewed_at = now(),
      updated_at = now()
  where id = p_batch_id;

  insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
  values (
    'au-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 6),
    v_actor_id, v_uid, v_actor_name,
    format('Підтверджено зведений платіж комісії на %s %s (%s записів)', v_batch.total_amount, v_batch.currency, coalesce(array_length(v_payment_ids, 1), 0)),
    'commission_payment_batch', p_batch_id, 'success'
  );

  return jsonb_build_object(
    'ok', true,
    'batch_id', p_batch_id,
    'payment_ids', to_jsonb(v_payment_ids)
  );
end;
$$;

revoke all on function public.approve_commission_payment_batch_atomic(text, text) from public, anon;
grant execute on function public.approve_commission_payment_batch_atomic(text, text) to authenticated, service_role;

create or replace function public.reject_commission_payment_batch_atomic(
  p_batch_id text,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_batch public.commission_payment_batches%rowtype;
  v_clean_reason text := trim(coalesce(p_reason, ''));
  v_actor_id text := 'admin';
  v_actor_name text := 'Адміністратор';
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
      using errcode = '42501';
  end if;

  if length(v_clean_reason) < 3 then
    raise exception 'Rejection reason must be at least 3 characters' using errcode = '22023';
  end if;

  select * into v_batch
  from public.commission_payment_batches
  where id = p_batch_id
  for update;

  if not found then
    raise exception 'Commission payment batch % not found', p_batch_id using errcode = 'P0002';
  end if;
  if v_batch.status <> 'pending_review' then
    raise exception 'Commission payment batch % has already been processed', p_batch_id using errcode = '22023';
  end if;

  if v_uid is not null then
    select
      coalesce(nullif(trim(id), ''), v_uid::text),
      coalesce(nullif(trim(full_name), ''), nullif(trim(email), ''), 'Адміністратор')
    into v_actor_id, v_actor_name
    from public.profiles
    where auth_user_id = v_uid
    limit 1;
    if not found then
      v_actor_id := v_uid::text;
      v_actor_name := 'Адміністратор';
    end if;
  end if;
  v_actor_id := coalesce(nullif(trim(v_actor_id), ''), 'admin');
  v_actor_name := coalesce(nullif(trim(v_actor_name), ''), 'Адміністратор');

  update public.commission_payment_batches
  set status = 'rejected',
      rejection_reason = v_clean_reason,
      reviewed_by = v_actor_name,
      reviewed_by_auth_uid = v_uid,
      reviewed_at = now(),
      updated_at = now()
  where id = p_batch_id;

  insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
  values (
    'au-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 6),
    v_actor_id, v_uid, v_actor_name,
    format('Відхилено зведений платіж комісії: %s', v_clean_reason),
    'commission_payment_batch', p_batch_id, 'success'
  );

  return jsonb_build_object(
    'ok', true,
    'batch_id', p_batch_id
  );
end;
$$;

revoke all on function public.reject_commission_payment_batch_atomic(text, text) from public, anon;
grant execute on function public.reject_commission_payment_batch_atomic(text, text) to authenticated, service_role;

-- 10h. resolve_booking_dispute_atomic -> requires `users_listings` or `commissions_finance`
create or replace function public.resolve_booking_dispute_atomic(
  p_booking_id text,
  p_final_status text,
  p_resolution text,
  p_accrue_commission boolean default false,
  p_adjusted_total numeric default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor_name text := 'Адміністратор';
  v_booking public.bookings%rowtype;
  v_updated public.bookings%rowtype;
  v_commission public.commission_entries%rowtype;
  v_has_commission boolean := false;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('users_listings')
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав для вирішення спорів по бронюваннях.'
      using errcode = '42501';
  end if;

  if p_final_status not in ('completed', 'early_checkout', 'no_show', 'cancelled') then
    raise exception 'Некоректний фінальний статус спору.' using errcode = '22023';
  end if;

  if length(trim(coalesce(p_resolution, ''))) < 5 then
    raise exception 'Вкажіть обґрунтоване рішення адміністратора (щонайменше 5 символів).'
      using errcode = '22023';
  end if;

  if v_uid is not null then
    select coalesce(nullif(trim(full_name), ''), nullif(trim(email), ''), 'Адміністратор')
    into v_actor_name
    from public.profiles
    where auth_user_id = v_uid or id = v_uid::text
    limit 1;
    v_actor_name := coalesce(nullif(trim(v_actor_name), ''), 'Адміністратор');
  elsif coalesce(auth.role(), '') = 'service_role' then
    v_actor_name := 'service_role';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання не знайдено.' using errcode = 'P0002';
  end if;

  perform set_config('rovvela.trusted_booking_rpc', '1', true);
  update public.bookings
  set status = p_final_status,
      completed_at = case
        when p_final_status in ('completed', 'early_checkout') then coalesce(completed_at, now())
        else completed_at
      end,
      actual_total_amount = coalesce(p_adjusted_total, actual_total_amount, total_amount),
      dispute_resolution = trim(p_resolution),
      dispute_resolved_by = v_actor_name,
      dispute_resolved_at = now(),
      commission_eligible = case
        when p_final_status in ('completed', 'early_checkout') and coalesce(p_accrue_commission, false) then true
        else false
      end,
      stay_verified_at = case
        when p_final_status in ('completed', 'early_checkout') and coalesce(p_accrue_commission, false)
          then coalesce(stay_verified_at, now())
        else stay_verified_at
      end,
      stay_verified_by = case
        when p_final_status in ('completed', 'early_checkout') and coalesce(p_accrue_commission, false)
          then coalesce(stay_verified_by, 'admin')
        else stay_verified_by
      end,
      host_stay_confirmation = case
        when p_final_status = 'no_show' then 'no_show'
        when p_final_status in ('completed', 'early_checkout') and coalesce(p_accrue_commission, false) then 'confirmed'
        else host_stay_confirmation
      end,
      updated_at = now()
  where id = p_booking_id
  returning * into v_updated;

  if p_final_status in ('cancelled', 'no_show') or not coalesce(p_accrue_commission, false) then
    if p_final_status in ('cancelled', 'no_show') then
      delete from public.availability where booking_id = p_booking_id and status = 'booked';
    end if;
    update public.commission_entries
    set status = 'waived',
        adjustment_reason = trim(p_resolution),
        adjusted_by = v_actor_name,
        updated_at = now()
    where booking_id = p_booking_id and paid_amount = 0;
  elsif p_final_status in ('completed', 'early_checkout') and coalesce(p_accrue_commission, false) then
    v_commission := public.accrue_commission_for_booking_internal(v_updated, p_adjusted_total);
    v_has_commission := (v_commission.id is not null);
  end if;
  perform set_config('rovvela.trusted_booking_rpc', '', true);

  return jsonb_build_object(
    'booking', to_jsonb(v_updated),
    'commission', case when v_has_commission then to_jsonb(v_commission) else null end
  );
end;
$$;

revoke all on function public.resolve_booking_dispute_atomic(text, text, text, boolean, numeric) from public, anon;
grant execute on function public.resolve_booking_dispute_atomic(text, text, text, boolean, numeric) to authenticated, service_role;

notify pgrst, 'reload schema';
