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
-- Security invariants (verified against Migrations 0001–0019):
--   - Preserves ROVVELA's Primary Administrator hierarchy (`is_primary_admin = true`
--     and `klapchyk@gmail.com` verified against `auth.users` & `public.profiles`).
--   - Primary Administrator ALWAYS retains full unrestricted access and is the ONLY
--     account allowed to appoint admins, edit `admin_permissions`, or revoke/delete admins.
--   - Legacy appointed admins with `admin_permissions IS NULL` keep full standard
--     access until explicitly restricted by the Primary Admin; explicit JSONB
--     objects fail closed (`false` for omitted keys).
--   - Zero reliance on `current_user` or `session_user` in executable SQL.
--   - Every `SECURITY DEFINER` function pins `set search_path = public, pg_temp`,
--     sets explicit `REVOKE ALL` / `GRANT`, and uses native `gen_random_uuid()`.
--   - Separate independent `SELECT` / `INSERT` / `UPDATE` / `DELETE` RLS policies
--     (zero overbroad `FOR ALL` policies granting accidental DELETE/SELECT).
--   - Public `anon` read policies never invoke `admin_has_permission()` or
--     `is_primary_admin()`, keeping both functions revoked from `anon`.
--   - Financial & booking history preservation: real listings with real bookings,
--     payments, or commission records are soft-deleted, never hard-deleted.
-- ============================================================================

-- ============================================================================
-- SECTION 0: Primary Administrator & Active Admin Foundation (0010/0018 compatible)
-- ============================================================================
-- Order matters for safe recovery from partially applied Production states:
--   1. Add missing columns, index, and CHECK constraint first (DDL only — no row triggers).
--   2. Create/replace `is_admin()`, `is_primary_admin()`, `normalize_admin_permissions_jsonb()`,
--      and `admin_has_permission()` in exact dependency order.
--   3. Replace `prevent_profile_privilege_escalation()` and attach its trigger BEFORE running
--      any `UPDATE public.profiles` backfill, so legacy/partial Production triggers cannot
--      abort the migration with ERROR 42501 when running in Supabase SQL Editor.
alter table public.profiles
  add column if not exists is_primary_admin boolean not null default false;

alter table public.profiles
  add column if not exists admin_permissions jsonb;

create index if not exists idx_profiles_is_primary_admin
  on public.profiles (is_primary_admin)
  where is_primary_admin = true;

-- Ensure `public.is_admin()` preserves Migration 0010 semantics with hardened search_path
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    auth.uid() is not null
    and exists (
      select 1
      from public.profiles p
      where (p.auth_user_id = auth.uid() or p.id = auth.uid()::text)
        and p.role = 'admin'
        and p.status = 'active'
    );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- Authoritative DB helper: true ONLY when the authenticated caller is an active Primary Administrator.
-- Preserves Migration 0018 semantics while verifying `klapchyk@gmail.com` against `auth.users`
-- (preventing profile-email spoofing while remaining resilient to profile email casing/blankness).
create or replace function public.is_primary_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    auth.uid() is not null
    and exists (
      select 1
      from public.profiles p
      where (p.auth_user_id = auth.uid() or p.id = auth.uid()::text)
        and p.role = 'admin'
        and p.status = 'active'
        and (
          p.is_primary_admin = true
          or exists (
            select 1
            from auth.users u
            where u.id = auth.uid()
              and lower(trim(coalesce(u.email, ''))) = 'klapchyk@gmail.com'
          )
        )
    );
$$;

revoke all on function public.is_primary_admin() from public, anon;
grant execute on function public.is_primary_admin() to authenticated, service_role;

-- ============================================================================
-- SECTION 1: Granular `admin_permissions` Constraint, Normalizer & Evaluator
-- ============================================================================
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

create or replace function public.normalize_admin_permissions_jsonb(p_raw jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public, pg_temp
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

create or replace function public.admin_has_permission(p_permission text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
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

-- ============================================================================
-- SECTION 2: Profile Privilege-Escalation & Delete Protection Triggers
-- ============================================================================
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_pg_role text := coalesce(current_setting('role', true), '');
  v_caller_uid uuid := auth.uid();
  -- Trusted backend (`service_role`) or direct DB-admin / SQL Editor / migration session
  -- (no PostgREST JWT claims and active PostgreSQL role is neither `anon` nor `authenticated`).
  -- PostgREST ALWAYS sets `request.jwt.claims` / `role = anon|authenticated`, even inside
  -- SECURITY DEFINER calls, so browser/API callers can NEVER satisfy this condition.
  v_is_trusted_service boolean := (
    v_role = 'service_role'
    or (
      v_role = ''
      and v_caller_uid is null
      and coalesce(nullif(current_setting('request.jwt.claims', true), ''), '') = ''
      and coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), '') = ''
      and v_pg_role not in ('anon', 'authenticated')
    )
  );
  v_is_self boolean := (
    v_caller_uid is not null
    and (old.auth_user_id = v_caller_uid or old.id = v_caller_uid::text)
  );
  v_old_is_primary boolean := coalesce(old.is_primary_admin, false)
    or (old.role = 'admin' and lower(trim(coalesce(old.email, ''))) = 'klapchyk@gmail.com')
    or exists (
      select 1
      from auth.users u
      where (u.id = old.auth_user_id or u.id::text = old.id)
        and lower(trim(coalesce(u.email, ''))) = 'klapchyk@gmail.com'
    );
  v_new_is_primary boolean := coalesce(new.is_primary_admin, false);
  v_changed_commission boolean := new.commission_override_pct is distinct from old.commission_override_pct;
  v_changed_restriction boolean := (
    coalesce(new.new_bookings_restricted, false) is distinct from coalesce(old.new_bookings_restricted, false)
    or coalesce(new.restriction_reason, '') is distinct from coalesce(old.restriction_reason, '')
    or new.restricted_at is distinct from old.restricted_at
  );
  -- Fail-closed JSONB diff covers EVERY non-financial/non-restriction column
  -- (including payout_settings, avatar_url, draft, is_demo, legal_*, role, status, etc.)
  v_changed_other_user_fields boolean := (
    (to_jsonb(new) - array[
      'commission_override_pct',
      'new_bookings_restricted',
      'restriction_reason',
      'restricted_at',
      'updated_at'
    ])
    is distinct from
    (to_jsonb(old) - array[
      'commission_override_pct',
      'new_bookings_restricted',
      'restriction_reason',
      'restricted_at',
      'updated_at'
    ])
  );
begin
  -- Trusted backend (`service_role`) or direct DB-admin/migration session bypass
  if v_is_trusted_service then
    -- Even under service_role or SQL Editor, protect Primary Admin from accidental restriction/demotion
    if v_old_is_primary then
      if new.role is distinct from 'admin'
         or new.status is distinct from 'active'
         or new.is_primary_admin is distinct from true
         or new.admin_permissions is not null then
        raise exception 'Primary administrator account invariants cannot be violated'
          using errcode = '42501';
      end if;
    end if;
    return new;
  end if;

  if v_caller_uid is null then
    raise exception 'Authentication required to update profiles'
      using errcode = '42501';
  end if;

  -- Immutable identity columns for all non-service clients
  if new.id is distinct from old.id then
    raise exception 'Changing profile id is forbidden'
      using errcode = '42501';
  end if;

  if new.auth_user_id is distinct from old.auth_user_id then
    raise exception 'Changing auth_user_id is forbidden'
      using errcode = '42501';
  end if;

  -- Nobody from client context may ever toggle is_primary_admin
  if v_new_is_primary is distinct from coalesce(old.is_primary_admin, false) then
    raise exception 'Changing is_primary_admin is forbidden'
      using errcode = '42501';
  end if;

  -- Block spoofing the Primary Administrator email on any non-primary profile
  if not v_old_is_primary
     and new.email is distinct from old.email
     and lower(trim(coalesce(new.email, ''))) = 'klapchyk@gmail.com' then
    raise exception 'Impersonating primary administrator email is forbidden'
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
    if new.role = 'admin' then
      new.can_host := true;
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
    if new.is_demo is distinct from old.is_demo
       and not public.admin_has_permission('site_settings') then
      raise exception 'Недостатньо прав для зміни демо-статусу профілю'
        using errcode = '42501';
    end if;

    -- Self-edits by an appointed admin: block self-modifying privileged fields unless allowed
    if v_is_self then
      if new.status is distinct from old.status then
        raise exception 'Cannot modify own account status'
          using errcode = '42501';
      end if;
      if new.is_tester is distinct from old.is_tester
         and not public.admin_has_permission('users_listings') then
        raise exception 'Недостатньо прав: потрібен доступ до «Користувачі та оголошення»'
          using errcode = '42501';
      end if;
      if v_changed_commission
         and not public.admin_has_permission('commissions_finance') then
        raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
          using errcode = '42501';
      end if;
      if v_changed_restriction
         and not public.admin_has_permission('users_listings')
         and not public.admin_has_permission('commissions_finance') then
        raise exception 'Недостатньо прав для зміни обмежень бронювань'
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

  -- Regular non-admin users: strict self-only & traveler -> host upgrade rules
  if not v_is_self then
    raise exception 'Insufficient permissions to modify another profile'
      using errcode = '42501';
  end if;

  if new.role = 'admin' and old.role is distinct from 'admin' then
    raise exception 'Cannot self-assign admin role'
      using errcode = '42501';
  end if;

  if new.role is distinct from old.role then
    if not (old.role = 'traveler' and new.role = 'host') then
      raise exception 'Direct role change is not allowed'
        using errcode = '42501';
    end if;
    new.can_host := true;
  end if;

  if new.status is distinct from old.status then
    raise exception 'Cannot modify own account status'
      using errcode = '42501';
  end if;

  if new.is_tester is distinct from old.is_tester then
    raise exception 'Cannot modify own tester status'
      using errcode = '42501';
  end if;

  if new.is_demo is distinct from old.is_demo then
    raise exception 'Cannot modify demo flag'
      using errcode = '42501';
  end if;

  if new.commission_override_pct is distinct from old.commission_override_pct then
    raise exception 'Cannot modify own commission override'
      using errcode = '42501';
  end if;

  if v_changed_restriction then
    raise exception 'Cannot modify own booking restriction'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.prevent_profile_privilege_escalation() from public, anon, authenticated;

drop trigger if exists trg_prevent_profile_escalation on public.profiles;
drop trigger if exists trg_prevent_profile_privilege_escalation on public.profiles;
create trigger trg_prevent_profile_privilege_escalation
  before update on public.profiles
  for each row
  execute function public.prevent_profile_privilege_escalation();

create or replace function public.protect_admin_profile_delete()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_pg_role text := coalesce(current_setting('role', true), '');
  v_caller_uid uuid := auth.uid();
  v_is_trusted_service boolean := (
    v_role = 'service_role'
    or (
      v_role = ''
      and v_caller_uid is null
      and coalesce(nullif(current_setting('request.jwt.claims', true), ''), '') = ''
      and coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), '') = ''
      and v_pg_role not in ('anon', 'authenticated')
    )
  );
  v_target_is_primary boolean := coalesce(old.is_primary_admin, false)
    or (old.role = 'admin' and lower(trim(coalesce(old.email, ''))) = 'klapchyk@gmail.com')
    or exists (
      select 1
      from auth.users u
      where (u.id = old.auth_user_id or u.id::text = old.id)
        and lower(trim(coalesce(u.email, ''))) = 'klapchyk@gmail.com'
    );
begin
  -- Primary Administrator can NEVER be deleted, not even via service_role or SQL Editor
  if v_target_is_primary then
    raise exception 'Primary administrator account cannot be deleted'
      using errcode = '42501';
  end if;

  if v_is_trusted_service then
    return old;
  end if;

  if v_caller_uid is null then
    raise exception 'Authentication required to delete profiles'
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

drop trigger if exists trg_protect_admin_profile_delete on public.profiles;
create trigger trg_protect_admin_profile_delete
  before delete on public.profiles
  for each row
  execute function public.protect_admin_profile_delete();

-- Ensure client roles have no direct DELETE privilege on profiles
revoke delete on table public.profiles from public, anon, authenticated;

-- Backfill Primary Administrator flag exclusively for project owner (`klapchyk@gmail.com`)
-- Runs AFTER columns, helper functions, and the hardened `prevent_profile_privilege_escalation()`
-- trigger are installed so partial-state Production recovery succeeds cleanly in SQL Editor.
update public.profiles p
set
  role = 'admin',
  can_host = true,
  status = 'active',
  is_primary_admin = true,
  admin_permissions = null,
  updated_at = now()
where exists (
    select 1
    from auth.users u
    where (u.id = p.auth_user_id or u.id::text = p.id)
      and lower(trim(coalesce(u.email, ''))) = 'klapchyk@gmail.com'
  )
  or (
    lower(trim(coalesce(p.email, ''))) = 'klapchyk@gmail.com'
    and p.auth_user_id is null
    and not exists (
      select 1
      from public.profiles p2
      where p2.is_primary_admin = true
    )
  );

-- ============================================================================
-- SECTION 3: Primary Administrator RPCs (Role Grant/Revoke, Appoint by Email, Permissions)
-- ============================================================================
create or replace function public.admin_manage_admin_role(
  p_target_profile_id text,
  p_make_admin boolean,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_caller_uid uuid := auth.uid();
  v_caller_email text;
  v_target public.profiles%rowtype;
  v_target_is_primary boolean := false;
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

  v_target_is_primary := coalesce(v_target.is_primary_admin, false)
    or lower(trim(coalesce(v_target.email, ''))) = 'klapchyk@gmail.com'
    or exists (
      select 1
      from auth.users u
      where (u.id = v_target.auth_user_id or u.id::text = v_target.id)
        and lower(trim(coalesce(u.email, ''))) = 'klapchyk@gmail.com'
    );

  if v_target_is_primary
     or (v_caller_uid is not null and (v_target.auth_user_id = v_caller_uid or v_target.id = v_caller_uid::text)) then
    raise exception 'Cannot change role of primary administrator or own account'
      using errcode = '42501';
  end if;

  if p_make_admin then
    if coalesce(v_target.is_demo, false) then
      raise exception 'Cannot appoint a demo profile as administrator'
        using errcode = '22023';
    end if;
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
    order by case when auth_user_id = v_caller_uid then 0 else 1 end
    limit 1;
  end if;

  insert into public.admin_logs (
    id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result
  ) values (
    'au-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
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
set search_path = public, pg_temp
as $$
declare
  v_caller_uid uuid := auth.uid();
  v_caller_email text;
  v_clean_email text := lower(trim(coalesce(p_email, '')));
  v_target public.profiles%rowtype;
  v_target_is_primary boolean := false;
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

  if v_clean_email = 'klapchyk@gmail.com' then
    raise exception 'Cannot modify primary administrator or own account'
      using errcode = '42501';
  end if;

  v_normalized_perms := public.normalize_admin_permissions_jsonb(p_permissions);

  -- Prefer real auth-linked non-demo profile matching auth.users email or profile email
  select p.* into v_target
  from public.profiles p
  left join auth.users u on (u.id = p.auth_user_id or u.id::text = p.id)
  where coalesce(p.is_demo, false) = false
    and (
      lower(trim(coalesce(u.email, ''))) = v_clean_email
      or lower(trim(coalesce(p.email, ''))) = v_clean_email
    )
  order by
    case when lower(trim(coalesce(u.email, ''))) = v_clean_email then 0 else 1 end,
    case when p.auth_user_id is not null then 0 else 1 end,
    p.created_at asc
  limit 1;

  if not found then
    raise exception 'Користувача з email % не знайдено. Користувач має спочатку зареєструватися.', v_clean_email
      using errcode = 'P0002';
  end if;

  v_target_is_primary := coalesce(v_target.is_primary_admin, false)
    or lower(trim(coalesce(v_target.email, ''))) = 'klapchyk@gmail.com'
    or exists (
      select 1
      from auth.users u
      where (u.id = v_target.auth_user_id or u.id::text = v_target.id)
        and lower(trim(coalesce(u.email, ''))) = 'klapchyk@gmail.com'
    );

  if v_target_is_primary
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
    order by case when auth_user_id = v_caller_uid then 0 else 1 end
    limit 1;
  end if;

  insert into public.admin_logs (
    id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result, metadata
  ) values (
    'au-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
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
set search_path = public, pg_temp
as $$
declare
  v_caller_uid uuid := auth.uid();
  v_caller_email text;
  v_target public.profiles%rowtype;
  v_target_is_primary boolean := false;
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

  v_target_is_primary := coalesce(v_target.is_primary_admin, false)
    or lower(trim(coalesce(v_target.email, ''))) = 'klapchyk@gmail.com'
    or exists (
      select 1
      from auth.users u
      where (u.id = v_target.auth_user_id or u.id::text = v_target.id)
        and lower(trim(coalesce(u.email, ''))) = 'klapchyk@gmail.com'
    );

  if v_target_is_primary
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
    order by case when auth_user_id = v_caller_uid then 0 else 1 end
    limit 1;
  end if;

  insert into public.admin_logs (
    id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result, metadata
  ) values (
    'au-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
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

-- ============================================================================
-- SECTION 4: Field-Level & History-Protection Triggers
-- ============================================================================

-- 4a. `public.platform_settings`: strictly separates `banking_requisites`,
--     `commissions_finance`, and `site_settings`, supports partial-admin `.upsert()`
--     on existing `'platform'` row, blocks new row creation by partial admins,
--     and blocks ALL non-`service_role` DELETEs.
create or replace function public.trg_platform_settings_enforce_permissions()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_pg_role text := coalesce(current_setting('role', true), '');
  v_is_trusted_service boolean := (
    v_role = 'service_role'
    or (
      v_role = ''
      and auth.uid() is null
      and coalesce(nullif(current_setting('request.jwt.claims', true), ''), '') = ''
      and coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), '') = ''
      and v_pg_role not in ('anon', 'authenticated')
    )
  );
  v_old_req jsonb;
  v_new_req jsonb;
  v_req_key text;
  v_banking_changed boolean := false;
  v_commissions_changed boolean := false;
  v_site_changed boolean := false;
  v_row_exists boolean := false;
begin
  if v_is_trusted_service then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    raise exception 'Видалення конфігурації платформи заборонено'
      using errcode = '42501';
  end if;

  if public.is_primary_admin() then
    return new;
  end if;

  if not public.is_admin() then
    raise exception 'Тільки активний адміністратор може змінювати налаштування платформи'
      using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    if new.id <> 'platform' then
      raise exception 'Дозволено працювати лише з основним рядком налаштувань платформи'
        using errcode = '42501';
    end if;

    select exists (
      select 1 from public.platform_settings where id = new.id
    ) into v_row_exists;

    if v_row_exists then
      -- Upsert conflict path: PostgreSQL will immediately execute BEFORE UPDATE
      -- where every changed column is verified individually.
      if not public.admin_has_permission('site_settings')
         and not public.admin_has_permission('commissions_finance')
         and not public.admin_has_permission('banking_requisites') then
        raise exception 'Недостатньо прав для зміни налаштувань платформи'
          using errcode = '42501';
      end if;
      return new;
    end if;

    -- Brand-new row insert requires all three platform_settings permissions
    if not public.admin_has_permission('site_settings')
       or not public.admin_has_permission('commissions_finance')
       or not public.admin_has_permission('banking_requisites') then
      raise exception 'Створення нового запису налаштувань платформи доступне лише головному адміністратору'
        using errcode = '42501';
    end if;
    return new;
  end if;

  -- UPDATE: immutable primary key
  if new.id is distinct from old.id then
    raise exception 'Зміна ідентифікатора налаштувань платформи заборонена'
      using errcode = '42501';
  end if;

  v_old_req := coalesce(old.operator_requisites, '{}'::jsonb);
  v_new_req := coalesce(new.operator_requisites, '{}'::jsonb);

  -- Banking & payment requisite columns
  if new.host_commission_online_pay_enabled is distinct from old.host_commission_online_pay_enabled then
    v_banking_changed := true;
  end if;

  -- Commission & financial settings columns
  if new.commission_pct is distinct from old.commission_pct
     or new.provider_fee_pct is distinct from old.provider_fee_pct
     or new.category_commissions is distinct from old.category_commissions
     or new.commission_due_days is distinct from old.commission_due_days
     or new.overdue_restriction_days is distinct from old.overdue_restriction_days
     or new.stay_confirmation_window_days is distinct from old.stay_confirmation_window_days then
    v_commissions_changed := true;
  end if;

  -- Site settings columns (explicit + fail-closed diff of any future/unlisted column)
  if (to_jsonb(new) - array[
       'host_commission_online_pay_enabled',
       'commission_pct',
       'provider_fee_pct',
       'category_commissions',
       'commission_due_days',
       'overdue_restriction_days',
       'stay_confirmation_window_days',
       'operator_requisites',
       'updated_at'
     ])
     is distinct from
     (to_jsonb(old) - array[
       'host_commission_online_pay_enabled',
       'commission_pct',
       'provider_fee_pct',
       'category_commissions',
       'commission_due_days',
       'overdue_restriction_days',
       'stay_confirmation_window_days',
       'operator_requisites',
       'updated_at'
     ]) then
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
  before insert or update or delete on public.platform_settings
  for each row
  execute function public.trg_platform_settings_enforce_permissions();

revoke delete on table public.platform_settings from public, anon, authenticated;

-- 4b. `public.listings`: prevent host/restricted-admin moderation bypass (hardens Migration 0009)
--     An appointed admin WITHOUT `users_listings` cannot unblock their own admin-blocked listing!
create or replace function public.prevent_host_listing_bypass()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_pg_role text := coalesce(current_setting('role', true), '');
  v_is_trusted_service boolean := (
    v_role = 'service_role'
    or (
      v_role = ''
      and auth.uid() is null
      and coalesce(nullif(current_setting('request.jwt.claims', true), ''), '') = ''
      and coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), '') = ''
      and v_pg_role not in ('anon', 'authenticated')
    )
  );
begin
  if v_is_trusted_service
     or public.admin_has_permission('users_listings') then
    return new;
  end if;

  if new.host_auth_uid is distinct from old.host_auth_uid then
    raise exception 'Тільки адміністратор може змінювати власника оголошення'
      using errcode = '42501';
  end if;

  if new.is_demo is distinct from old.is_demo then
    raise exception 'Тільки адміністратор може змінювати статус демо-оголошення'
      using errcode = '42501';
  end if;

  if old.status = 'blocked' then
    raise exception 'Заблоковане оголошення може змінити або відновити лише адміністратор'
      using errcode = '42501';
  end if;

  if old.status = 'paused' and coalesce(old.paused_by, '') = 'admin' and new.status = 'published' then
    raise exception 'Оголошення призупинено адміністратором і потребує перевірки перед відновленням'
      using errcode = '42501';
  end if;

  if old.status in ('rejected', 'needs_fixes') and new.status = 'published' then
    raise exception 'Після рішення адміністратора оголошення має пройти повторну перевірку'
      using errcode = '42501';
  end if;

  if coalesce(new.paused_by, '') = 'admin' then
    raise exception 'Недостатньо прав для встановлення статусу паузи адміністратора'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.prevent_host_listing_bypass() from public, anon, authenticated;

-- 4c. `public.listings`: field-level trigger separating `users_listings` from `commissions_finance`
create or replace function public.trg_listings_enforce_admin_permissions()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_pg_role text := coalesce(current_setting('role', true), '');
  v_uid uuid := auth.uid();
  v_is_trusted_service boolean := (
    v_role = 'service_role'
    or (
      v_role = ''
      and v_uid is null
      and coalesce(nullif(current_setting('request.jwt.claims', true), ''), '') = ''
      and coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), '') = ''
      and v_pg_role not in ('anon', 'authenticated')
    )
  );
  v_is_owner boolean := false;
  v_comm_changed boolean := new.commission_override_pct is distinct from old.commission_override_pct;
  v_other_changed boolean := (
    to_jsonb(new) - array['commission_override_pct', 'updated_at']
    is distinct from
    to_jsonb(old) - array['commission_override_pct', 'updated_at']
  );
begin
  if v_is_trusted_service or public.is_primary_admin() then
    return new;
  end if;

  if v_uid is null then
    raise exception 'Authentication required to update listings'
      using errcode = '42501';
  end if;

  v_is_owner := (
    old.host_auth_uid = v_uid
    or exists (
      select 1
      from public.profiles p
      where p.id = old.host_id
        and (p.auth_user_id = v_uid or p.id = v_uid::text)
        and p.status = 'active'
    )
  );

  -- Own listings managed by their host are governed by normal host rules (+ prevent_host_listing_bypass)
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

-- 4d. `public.listings` BEFORE DELETE guard: preserves real booking/payment/commission history
create or replace function public.trg_listings_protect_history_delete()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_pg_role text := coalesce(current_setting('role', true), '');
  v_uid uuid := auth.uid();
  v_is_trusted_service boolean := (
    v_role = 'service_role'
    or (
      v_role = ''
      and v_uid is null
      and coalesce(nullif(current_setting('request.jwt.claims', true), ''), '') = ''
      and coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), '') = ''
      and v_pg_role not in ('anon', 'authenticated')
    )
  );
  v_is_owner boolean := false;
  v_real_history integer := 0;
begin
  if not v_is_trusted_service then
    if v_uid is null then
      raise exception 'Authentication required to delete listings'
        using errcode = '42501';
    end if;

    v_is_owner := (
      old.host_auth_uid = v_uid
      or exists (
        select 1
        from public.profiles p
        where p.id = old.host_id
          and (p.auth_user_id = v_uid or p.id = v_uid::text)
          and p.status = 'active'
      )
    );

    if not v_is_owner and not public.admin_has_permission('users_listings') then
      raise exception 'Недостатньо прав: потрібен доступ до «Користувачі та оголошення»'
        using errcode = '42501';
    end if;
  end if;

  -- Never allow physical DELETE of a real (non-demo, non-test) listing that has real history
  if not coalesce(old.is_demo, false) and not coalesce(old.is_test, false) then
    select
      (select count(*) from public.bookings b where b.listing_id = old.id and coalesce(b.is_test, false) = false and coalesce(b.is_demo, false) = false)
      + (select count(*) from public.payments p where p.listing_id = old.id and coalesce(p.is_test, false) = false)
      + (select count(*) from public.commission_entries ce where ce.listing_id = old.id and coalesce(ce.is_test, false) = false)
    into v_real_history;

    if v_real_history > 0 then
      raise exception 'LISTING_HISTORY_IMMUTABLE: Об''єкт має історію бронювань або платежів (% записів). Використовуйте безпечне м''яке видалення.', v_real_history
        using errcode = '23503';
    end if;
  end if;

  return old;
end;
$$;

revoke all on function public.trg_listings_protect_history_delete() from public, anon, authenticated;

drop trigger if exists trg_listings_protect_history_delete on public.listings;
create trigger trg_listings_protect_history_delete
  before delete on public.listings
  for each row
  execute function public.trg_listings_protect_history_delete();

-- 4e. `public.commission_entries` BEFORE DELETE guard: protect financial ledger history
create or replace function public.trg_commission_entries_protect_history()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_is_demo_or_test boolean := false;
begin
  select
    coalesce(old.is_test, false)
    or coalesce(b.is_test, false)
    or coalesce(b.is_demo, false)
    or coalesce(l.is_demo, false)
    or coalesce(l.is_test, false)
  into v_is_demo_or_test
  from (select 1) s
  left join public.bookings b on b.id = old.booking_id
  left join public.listings l on l.id = old.listing_id;

  if not coalesce(v_is_demo_or_test, false) then
    raise exception 'COMMISSION_ENTRY_IMMUTABLE: Видалення реального запису нарахування комісії (%) заборонено', old.id
      using errcode = '42501';
  end if;

  return old;
end;
$$;

revoke all on function public.trg_commission_entries_protect_history() from public, anon, authenticated;

drop trigger if exists trg_commission_entries_protect_history on public.commission_entries;
create trigger trg_commission_entries_protect_history
  before delete on public.commission_entries
  for each row
  execute function public.trg_commission_entries_protect_history();

-- 4f. `public.admin_logs` immutability guard: audit logs can never be edited or deleted by clients
create or replace function public.trg_admin_logs_immutable()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_pg_role text := coalesce(current_setting('role', true), '');
  v_is_trusted_service boolean := (
    v_role = 'service_role'
    or (
      v_role = ''
      and auth.uid() is null
      and coalesce(nullif(current_setting('request.jwt.claims', true), ''), '') = ''
      and coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), '') = ''
      and v_pg_role not in ('anon', 'authenticated')
    )
  );
begin
  if v_is_trusted_service then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  raise exception 'Журнал аудиту адміністраторів захищений від редагування та видалення'
    using errcode = '42501';
end;
$$;

revoke all on function public.trg_admin_logs_immutable() from public, anon, authenticated;

drop trigger if exists trg_admin_logs_immutable on public.admin_logs;
create trigger trg_admin_logs_immutable
  before update or delete on public.admin_logs
  for each row
  execute function public.trg_admin_logs_immutable();

revoke update, delete on table public.admin_logs from public, anon, authenticated;
revoke delete on table public.payments from public, anon, authenticated;
revoke delete on table public.payment_transactions from public, anon, authenticated;
revoke delete on table public.commission_entries from public, anon, authenticated;
revoke delete on table public.commission_rate_history from public, anon, authenticated;
revoke delete on table public.owner_payouts from public, anon, authenticated;

-- 4g. `public.bookings` trigger: enforce granular admin permissions on booking mutations
--     (hardens Migration 0019's `enforce_booking_status_transitions` so restricted admins
--      cannot bypass `users_listings` or tamper with financial columns without `commissions_finance`)
create or replace function public.enforce_booking_status_transitions()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_pg_role text := coalesce(current_setting('role', true), '');
  v_is_service boolean := (
    v_role = 'service_role'
    or (
      v_role = ''
      and auth.uid() is null
      and coalesce(nullif(current_setting('request.jwt.claims', true), ''), '') = ''
      and coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), '') = ''
      and v_pg_role not in ('anon', 'authenticated')
    )
  );
  v_can_manage_bookings boolean := false;
  v_can_finance boolean := false;
  v_is_trusted_rpc boolean := (coalesce(current_setting('rovvela.trusted_booking_rpc', true), '') = '1');
  v_is_privileged boolean := false;
  v_clean_time text;
  v_clean_tz text;
begin
  if auth.uid() is not null then
    v_can_finance := public.admin_has_permission('commissions_finance');
    v_can_manage_bookings := (public.admin_has_permission('users_listings') or v_can_finance);
  end if;
  v_is_privileged := (v_is_service or v_can_manage_bookings or v_is_trusted_rpc);

  -- Normalize check_out_time & timezone consistently
  v_clean_time := coalesce(nullif(trim(new.check_out_time), ''), '12:00');
  if v_clean_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    v_clean_time := '12:00';
  end if;
  v_clean_tz := coalesce(nullif(trim(new.timezone), ''), 'Europe/Kyiv');
  new.check_out_time := v_clean_time;
  new.timezone := v_clean_tz;

  -- Block direct non-privileged client INSERT spoofing server-managed fields
  if tg_op = 'INSERT' and not v_is_privileged then
    if new.completed_at is not null
       or new.auto_completed_at is not null
       or new.stay_verified_at is not null
       or new.stay_verified_by is not null
       or new.commission_eligible is not null
       or coalesce(new.host_stay_confirmation, 'pending') <> 'pending'
       or new.host_stay_confirmed_at is not null
       or new.mutual_checkin_confirmed_at is not null
       or new.dispute_resolved_at is not null
       or new.dispute_resolved_by is not null
       or coalesce(new.dispute_resolution, '') <> ''
       or coalesce(new.is_demo, false) = true
       or coalesce(new.payment_status, 'unpaid') <> 'unpaid'
       or coalesce(new.host_payment_status, 'awaiting_onsite') = 'owner_confirmed' then
      raise exception 'Системні, фінансові та верифікаційні поля бронювання не можуть бути задані напряму клієнтом.'
        using errcode = '42501';
    end if;
  end if;

  if tg_op = 'UPDATE' then
    -- Protect ALL financial, schedule, ownership, verification & dispute-resolution fields
    -- against direct client tampering (must pass through validated RPCs or authorized admin/service_role)
    if not v_is_privileged then
      if new.listing_id is distinct from old.listing_id
         or new.traveler_id is distinct from old.traveler_id
         or new.traveler_auth_uid is distinct from old.traveler_auth_uid
         or new.host_id is distinct from old.host_id
         or new.host_auth_uid is distinct from old.host_auth_uid
         or new.check_in is distinct from old.check_in
         or new.check_out is distinct from old.check_out
         or new.check_out_time is distinct from old.check_out_time
         or new.timezone is distinct from old.timezone
         or new.checkout_at is distinct from old.checkout_at
         or new.nights is distinct from old.nights
         or new.guests is distinct from old.guests
         or new.currency is distinct from old.currency
         or new.total_amount is distinct from old.total_amount
         or new.actual_total_amount is distinct from old.actual_total_amount
         or new.actual_nights is distinct from old.actual_nights
         or new.commission_pct is distinct from old.commission_pct
         or new.commission_amount is distinct from old.commission_amount
         or new.provider_fee_pct is distinct from old.provider_fee_pct
         or new.provider_fee is distinct from old.provider_fee
         or new.net_platform_revenue is distinct from old.net_platform_revenue
         or new.payment_status is distinct from old.payment_status
         or new.payment_order_id is distinct from old.payment_order_id
         or new.payment_provider is distinct from old.payment_provider
         or new.payment_mode is distinct from old.payment_mode
         or new.refund_amount is distinct from old.refund_amount
         or new.refund_ref is distinct from old.refund_ref
         or new.completed_at is distinct from old.completed_at
         or new.auto_completed_at is distinct from old.auto_completed_at
         or new.host_stay_confirmation is distinct from old.host_stay_confirmation
         or new.host_stay_confirmed_at is distinct from old.host_stay_confirmed_at
         or new.stay_verified_at is distinct from old.stay_verified_at
         or new.stay_verified_by is distinct from old.stay_verified_by
         or new.commission_eligible is distinct from old.commission_eligible
         or new.mutual_checkin_confirmed_at is distinct from old.mutual_checkin_confirmed_at
         or (
           new.host_payment_status is distinct from old.host_payment_status
           and new.host_payment_status = 'owner_confirmed'
         )
         or new.dispute_resolved_by is distinct from old.dispute_resolved_by
         or new.dispute_resolved_at is distinct from old.dispute_resolved_at
         or new.dispute_resolution is distinct from old.dispute_resolution
         or new.is_test is distinct from old.is_test
         or new.is_demo is distinct from old.is_demo then
        raise exception 'Фінансові, часові, верифікаційні та системні параметри бронювання захищені від прямої зміни.'
          using errcode = '42501';
      end if;
    elsif not v_is_service and not v_is_trusted_rpc and not v_can_finance then
      -- Admin with `users_listings` ONLY (without `commissions_finance`) cannot directly edit financial fields
      if new.total_amount is distinct from old.total_amount
         or new.actual_total_amount is distinct from old.actual_total_amount
         or new.commission_pct is distinct from old.commission_pct
         or new.commission_amount is distinct from old.commission_amount
         or new.provider_fee_pct is distinct from old.provider_fee_pct
         or new.provider_fee is distinct from old.provider_fee
         or new.net_platform_revenue is distinct from old.net_platform_revenue
         or new.payment_status is distinct from old.payment_status
         or new.payment_order_id is distinct from old.payment_order_id
         or new.payment_provider is distinct from old.payment_provider
         or new.payment_mode is distinct from old.payment_mode
         or new.refund_amount is distinct from old.refund_amount
         or new.refund_ref is distinct from old.refund_ref
         or new.commission_eligible is distinct from old.commission_eligible then
        raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
          using errcode = '42501';
      end if;
    end if;
  end if;

  -- ALWAYS recompute checkout_at server-side on INSERT, when NULL, or when schedule changes
  if tg_op = 'INSERT'
     or new.checkout_at is null
     or (
       tg_op = 'UPDATE'
       and (
         new.check_out is distinct from old.check_out
         or new.check_out_time is distinct from old.check_out_time
         or new.timezone is distinct from old.timezone
         or new.checkout_at is distinct from old.checkout_at
       )
     ) then
    new.checkout_at := public.compute_booking_checkout_at(
      new.check_out,
      new.check_out_time,
      new.timezone
    );
  end if;

  if tg_op = 'UPDATE' then
    if new.status is distinct from old.status then
      if new.status = 'completed' then
        if old.status in ('pending', 'awaiting_payment') and not v_can_manage_bookings and not v_is_service then
          raise exception 'Непідтверджене бронювання не може перейти безпосередньо у статус completed.'
            using errcode = '22023';
        end if;
        if not v_is_service and not v_can_manage_bookings and now() < new.checkout_at then
          raise exception 'Бронювання не може бути завершене до настання часу виїзду (%).', new.checkout_at
            using errcode = '22023';
        end if;
        if new.completed_at is null then
          new.completed_at := now();
        end if;
      end if;

      if new.status = 'no_show' and not v_is_privileged and now() < new.checkout_at then
        raise exception 'Позначити, що проживання не відбулося, можна після настання часу виїзду (%).', new.checkout_at
          using errcode = '22023';
      end if;

      if not v_is_privileged then
        if old.status in ('cancelled', 'rejected', 'no_show', 'early_checkout') then
          raise exception 'Закрите бронювання (%) неможливо перевести у статус %.', old.status, new.status
            using errcode = '42501';
        end if;
        if old.status = 'completed' and new.status <> 'needs_review' then
          raise exception 'Завершене бронювання неможливо перевести у статус %.', new.status
            using errcode = '42501';
        end if;
      end if;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_booking_status_transitions() from public, anon, authenticated;

-- ============================================================================
-- SECTION 5: Granular, Independent RLS Policies Across All Admin-Managed Tables
--            (Zero `FOR ALL` policies; separate `TO anon` vs `TO authenticated`
--             read policies so `anon` never executes `admin_has_permission()`)
-- ============================================================================

-- 5a. platform_settings: replace `FOR ALL` with independent INSERT and UPDATE (NO DELETE)
drop policy if exists "platform_settings_admin_write" on public.platform_settings;
drop policy if exists "platform_settings_admin_insert" on public.platform_settings;
drop policy if exists "platform_settings_admin_update" on public.platform_settings;

create policy "platform_settings_admin_insert" on public.platform_settings
  for insert
  to authenticated
  with check (
    id = 'platform'
    and (
      public.admin_has_permission('site_settings')
      or public.admin_has_permission('commissions_finance')
      or public.admin_has_permission('banking_requisites')
    )
  );

create policy "platform_settings_admin_update" on public.platform_settings
  for update
  to authenticated
  using (
    public.admin_has_permission('site_settings')
    or public.admin_has_permission('commissions_finance')
    or public.admin_has_permission('banking_requisites')
  )
  with check (
    id = 'platform'
    and (
      public.admin_has_permission('site_settings')
      or public.admin_has_permission('commissions_finance')
      or public.admin_has_permission('banking_requisites')
    )
  );

-- 5b. legal_document_versions & user_legal_consents
drop policy if exists "legal_doc_versions_admin_insert" on public.legal_document_versions;
create policy "legal_doc_versions_admin_insert" on public.legal_document_versions
  for insert
  to authenticated
  with check (public.admin_has_permission('site_settings'));

drop policy if exists "user_legal_consents_read_own_or_admin" on public.user_legal_consents;
create policy "user_legal_consents_read_own_or_admin" on public.user_legal_consents
  for select
  to authenticated
  using (
    auth_user_id = auth.uid()
    or public.admin_has_permission('site_settings')
    or public.admin_has_permission('users_listings')
  );

-- 5c. admin_logs: replace `FOR ALL` with independent SELECT and INSERT (NO UPDATE/DELETE)
drop policy if exists "admin_logs_admin_all" on public.admin_logs;
drop policy if exists "admin_logs_admin_select" on public.admin_logs;
drop policy if exists "admin_logs_admin_insert" on public.admin_logs;

create policy "admin_logs_admin_select" on public.admin_logs
  for select
  to authenticated
  using (
    public.is_primary_admin()
    or public.admin_has_permission('site_settings')
    or public.admin_has_permission('commissions_finance')
    or public.admin_has_permission('banking_requisites')
    or public.admin_has_permission('users_listings')
  );

create policy "admin_logs_admin_insert" on public.admin_logs
  for insert
  to authenticated
  with check (
    public.is_primary_admin()
    or public.admin_has_permission('site_settings')
    or public.admin_has_permission('commissions_finance')
    or public.admin_has_permission('banking_requisites')
    or public.admin_has_permission('users_listings')
  );

-- 5d. profiles: hardened SELECT, INSERT, and UPDATE (NO DELETE policy)
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select
  to authenticated
  using (
    auth_user_id = auth.uid()
    or id = auth.uid()::text
    or public.is_primary_admin()
    or public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
  );

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert
  to authenticated
  with check (
    id = auth.uid()::text
    and auth.uid() = auth_user_id
    and role in ('traveler', 'host')
    and status = 'active'
    and coalesce(is_primary_admin, false) = false
    and admin_permissions is null
    and coalesce(is_tester, false) = false
    and coalesce(is_demo, false) = false
    and commission_override_pct is null
    and coalesce(new_bookings_restricted, false) = false
    and lower(trim(coalesce(email, ''))) <> 'klapchyk@gmail.com'
  );

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
  for update
  to authenticated
  using (
    auth_user_id = auth.uid()
    or id = auth.uid()::text
    or public.is_primary_admin()
    or public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
  )
  with check (
    auth_user_id = auth.uid()
    or id = auth.uid()::text
    or public.is_primary_admin()
    or (
      role <> 'admin'
      and (
        public.admin_has_permission('users_listings')
        or public.admin_has_permission('commissions_finance')
      )
    )
  );

-- 5e. listings: separate anon/authenticated SELECT, independent INSERT, UPDATE, DELETE
drop policy if exists "listings_public_read" on public.listings;
drop policy if exists "listings_public_read_anon" on public.listings;
drop policy if exists "listings_public_read_authenticated" on public.listings;

create policy "listings_public_read_anon" on public.listings
  for select
  to anon
  using (
    deleted_at is null
    and status <> 'deleted'
    and status in ('published', 'demo')
    and coalesce(is_test, false) = false
  );

create policy "listings_public_read_authenticated" on public.listings
  for select
  to authenticated
  using (
    deleted_at is null
    and status <> 'deleted'
    and (
      (status in ('published', 'demo') and (coalesce(is_test, false) = false or public.is_tester_or_admin()))
      or host_auth_uid = auth.uid()
      or exists (
        select 1
        from public.profiles p
        where p.id = listings.host_id
          and (p.auth_user_id = auth.uid() or p.id = auth.uid()::text)
      )
      or public.admin_has_permission('users_listings')
      or public.admin_has_permission('commissions_finance')
    )
  );

drop policy if exists listings_host_insert on public.listings;
create policy listings_host_insert on public.listings
  for insert
  to authenticated
  with check (
    public.admin_has_permission('users_listings')
    or (
      auth.uid() is not null
      and host_auth_uid = auth.uid()
      and is_demo = false
      and status in ('draft', 'pending', 'moderation', 'published')
      and commission_override_pct is null
    )
  );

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
            and (p.auth_user_id = auth.uid() or p.id = auth.uid()::text)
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
            and (p.auth_user_id = auth.uid() or p.id = auth.uid()::text)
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

-- 5f. listing_photos: separate anon/authenticated SELECT, independent INSERT/UPDATE/DELETE
drop policy if exists "listing_photos_read" on public.listing_photos;
drop policy if exists "listing_photos_read_anon" on public.listing_photos;
drop policy if exists "listing_photos_read_authenticated" on public.listing_photos;
drop policy if exists "listing_photos_write_owner_or_admin" on public.listing_photos;
drop policy if exists "listing_photos_insert_owner_or_admin" on public.listing_photos;
drop policy if exists "listing_photos_update_owner_or_admin" on public.listing_photos;
drop policy if exists "listing_photos_delete_owner_or_admin" on public.listing_photos;

create policy "listing_photos_read_anon" on public.listing_photos
  for select
  to anon
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.deleted_at is null
        and l.status in ('published', 'demo')
        and coalesce(l.is_test, false) = false
    )
  );

create policy "listing_photos_read_authenticated" on public.listing_photos
  for select
  to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.deleted_at is null
        and (
          (l.status in ('published', 'demo') and coalesce(l.is_test, false) = false)
          or (coalesce(l.is_test, false) = true and (l.host_auth_uid = auth.uid() or public.is_tester_or_admin()))
          or l.host_auth_uid = auth.uid()
          or public.admin_has_permission('users_listings')
          or public.admin_has_permission('commissions_finance')
        )
    )
  );

create policy "listing_photos_insert_owner_or_admin" on public.listing_photos
  for insert
  to authenticated
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "listing_photos_update_owner_or_admin" on public.listing_photos
  for update
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  )
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "listing_photos_delete_owner_or_admin" on public.listing_photos
  for delete
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

-- 5g. listing_amenities: separate anon/authenticated SELECT, independent INSERT/UPDATE/DELETE
drop policy if exists "listing_amenities_read" on public.listing_amenities;
drop policy if exists "listing_amenities_read_anon" on public.listing_amenities;
drop policy if exists "listing_amenities_read_authenticated" on public.listing_amenities;
drop policy if exists "listing_amenities_write_owner_or_admin" on public.listing_amenities;
drop policy if exists "listing_amenities_insert_owner_or_admin" on public.listing_amenities;
drop policy if exists "listing_amenities_update_owner_or_admin" on public.listing_amenities;
drop policy if exists "listing_amenities_delete_owner_or_admin" on public.listing_amenities;

create policy "listing_amenities_read_anon" on public.listing_amenities
  for select
  to anon
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.deleted_at is null
        and l.status in ('published', 'demo')
        and coalesce(l.is_test, false) = false
    )
  );

create policy "listing_amenities_read_authenticated" on public.listing_amenities
  for select
  to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.deleted_at is null
        and (
          (l.status in ('published', 'demo') and coalesce(l.is_test, false) = false)
          or (coalesce(l.is_test, false) = true and (l.host_auth_uid = auth.uid() or public.is_tester_or_admin()))
          or l.host_auth_uid = auth.uid()
          or public.admin_has_permission('users_listings')
          or public.admin_has_permission('commissions_finance')
        )
    )
  );

create policy "listing_amenities_insert_owner_or_admin" on public.listing_amenities
  for insert
  to authenticated
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "listing_amenities_update_owner_or_admin" on public.listing_amenities
  for update
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  )
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "listing_amenities_delete_owner_or_admin" on public.listing_amenities
  for delete
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

-- 5h. availability, seasonal_prices, calendar_blocks, iCal tables: independent INSERT/UPDATE/DELETE
drop policy if exists "availability_host_or_admin_write" on public.availability;
drop policy if exists "availability_insert_owner_or_admin" on public.availability;
drop policy if exists "availability_update_owner_or_admin" on public.availability;
drop policy if exists "availability_delete_owner_or_admin" on public.availability;

create policy "availability_insert_owner_or_admin" on public.availability
  for insert
  to authenticated
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "availability_update_owner_or_admin" on public.availability
  for update
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  )
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "availability_delete_owner_or_admin" on public.availability
  for delete
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

drop policy if exists "seasonal_prices_owner_or_admin_write" on public.seasonal_prices;
drop policy if exists "seasonal_prices_insert_owner_or_admin" on public.seasonal_prices;
drop policy if exists "seasonal_prices_update_owner_or_admin" on public.seasonal_prices;
drop policy if exists "seasonal_prices_delete_owner_or_admin" on public.seasonal_prices;

create policy "seasonal_prices_insert_owner_or_admin" on public.seasonal_prices
  for insert
  to authenticated
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "seasonal_prices_update_owner_or_admin" on public.seasonal_prices
  for update
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  )
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "seasonal_prices_delete_owner_or_admin" on public.seasonal_prices
  for delete
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

drop policy if exists "calendar_blocks_owner_or_admin_all" on public.listing_calendar_blocks;
drop policy if exists "calendar_blocks_select_owner_or_admin" on public.listing_calendar_blocks;
drop policy if exists "calendar_blocks_insert_owner_or_admin" on public.listing_calendar_blocks;
drop policy if exists "calendar_blocks_update_owner_or_admin" on public.listing_calendar_blocks;
drop policy if exists "calendar_blocks_delete_owner_or_admin" on public.listing_calendar_blocks;

create policy "calendar_blocks_select_owner_or_admin" on public.listing_calendar_blocks
  for select
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "calendar_blocks_insert_owner_or_admin" on public.listing_calendar_blocks
  for insert
  to authenticated
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "calendar_blocks_update_owner_or_admin" on public.listing_calendar_blocks
  for update
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  )
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "calendar_blocks_delete_owner_or_admin" on public.listing_calendar_blocks
  for delete
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

drop policy if exists "ical_feeds_owner_or_admin" on public.listing_ical_feeds;
drop policy if exists "ical_feeds_select_owner_or_admin" on public.listing_ical_feeds;
drop policy if exists "ical_feeds_insert_owner_or_admin" on public.listing_ical_feeds;
drop policy if exists "ical_feeds_update_owner_or_admin" on public.listing_ical_feeds;
drop policy if exists "ical_feeds_delete_owner_or_admin" on public.listing_ical_feeds;

create policy "ical_feeds_select_owner_or_admin" on public.listing_ical_feeds
  for select
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "ical_feeds_insert_owner_or_admin" on public.listing_ical_feeds
  for insert
  to authenticated
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "ical_feeds_update_owner_or_admin" on public.listing_ical_feeds
  for update
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  )
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

create policy "ical_feeds_delete_owner_or_admin" on public.listing_ical_feeds
  for delete
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

drop policy if exists "ical_conflicts_owner_or_admin_read" on public.listing_ical_sync_conflicts;
create policy "ical_conflicts_owner_or_admin_read" on public.listing_ical_sync_conflicts
  for select
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

drop policy if exists "ical_conflicts_owner_or_admin_update" on public.listing_ical_sync_conflicts;
create policy "ical_conflicts_owner_or_admin_update" on public.listing_ical_sync_conflicts
  for update
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  )
  with check (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

drop policy if exists "ical_tokens_owner_or_admin" on public.listing_ical_tokens;
create policy "ical_tokens_owner_or_admin" on public.listing_ical_tokens
  for select
  to authenticated
  using (
    public.admin_has_permission('users_listings')
    or public.is_listing_owner(listing_id)
  );

-- 5i. bookings: enforce `users_listings` / `commissions_finance` for non-party admins
drop policy if exists "bookings_read_party_or_admin" on public.bookings;
create policy "bookings_read_party_or_admin" on public.bookings
  for select
  to authenticated
  using (
    traveler_auth_uid = auth.uid()
    or host_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
  );

drop policy if exists "bookings_insert_traveler" on public.bookings;
create policy "bookings_insert_traveler" on public.bookings
  for insert
  to authenticated
  with check (
    public.admin_has_permission('users_listings')
    or (
      auth.uid() is not null
      and traveler_auth_uid = auth.uid()
      and status in ('confirmed', 'pending', 'awaiting_payment')
      and payment_status = 'unpaid'
      and (
        is_test = false
        or (is_test = true and public.is_tester_or_admin() and public.is_test_mode_enabled())
      )
    )
  );

drop policy if exists "bookings_update_party_or_admin" on public.bookings;
create policy "bookings_update_party_or_admin" on public.bookings
  for update
  to authenticated
  using (
    traveler_auth_uid = auth.uid()
    or host_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
  )
  with check (
    public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
    or (traveler_auth_uid = auth.uid() and status in ('awaiting_payment', 'pending', 'cancelled', 'needs_review'))
    or (host_auth_uid = auth.uid() and status in ('pending', 'confirmed', 'completed', 'rejected', 'cancelled', 'needs_review'))
  );

-- 5j. reviews, support_requests, messages, notifications, favorites, push_subscriptions
drop policy if exists "reviews_read_public_or_party" on public.reviews;
drop policy if exists "reviews_read_public_anon" on public.reviews;
drop policy if exists "reviews_read_public_or_party_authenticated" on public.reviews;

create policy "reviews_read_public_anon" on public.reviews
  for select
  to anon
  using (status = 'published');

create policy "reviews_read_public_or_party_authenticated" on public.reviews
  for select
  to authenticated
  using (
    status = 'published'
    or author_auth_uid = auth.uid()
    or host_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
  );

drop policy if exists "reviews_insert_after_completed_booking" on public.reviews;
create policy "reviews_insert_after_completed_booking" on public.reviews
  for insert
  to authenticated
  with check (
    public.admin_has_permission('users_listings')
    or (
      auth.uid() is not null
      and author_auth_uid = auth.uid()
      and status = 'published'
      and exists (
        select 1 from public.bookings b
        where b.listing_id = listing_id
          and b.traveler_auth_uid = auth.uid()
          and b.status = 'completed'
      )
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

drop policy if exists "support_requests_read_own_or_admin" on public.support_requests;
create policy "support_requests_read_own_or_admin" on public.support_requests
  for select
  to authenticated
  using (
    user_auth_uid = auth.uid()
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

drop policy if exists "messages_read_participants" on public.messages;
create policy "messages_read_participants" on public.messages
  for select
  to authenticated
  using (
    traveler_auth_uid = auth.uid()
    or host_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
  );

drop policy if exists "messages_insert_participants" on public.messages;
create policy "messages_insert_participants" on public.messages
  for insert
  to authenticated
  with check (
    public.admin_has_permission('users_listings')
    or (sender_role = 'guest' and traveler_auth_uid = auth.uid())
    or (sender_role = 'host' and host_auth_uid = auth.uid())
  );

drop policy if exists "messages_update_read_flag" on public.messages;
create policy "messages_update_read_flag" on public.messages
  for update
  to authenticated
  using (
    traveler_auth_uid = auth.uid()
    or host_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
  )
  with check (
    traveler_auth_uid = auth.uid()
    or host_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
  );

drop policy if exists "notifications_read_own_or_admin" on public.notifications;
create policy "notifications_read_own_or_admin" on public.notifications
  for select
  to authenticated
  using (
    user_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
  );

drop policy if exists "notifications_insert_authenticated" on public.notifications;
create policy "notifications_insert_authenticated" on public.notifications
  for insert
  to authenticated
  with check (
    public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
    or (
      auth.uid() is not null
      and (
        user_auth_uid = auth.uid()
        or exists (
          select 1 from public.bookings b
          where (b.traveler_auth_uid = auth.uid() and b.host_auth_uid = user_auth_uid)
             or (b.host_auth_uid = auth.uid() and b.traveler_auth_uid = user_auth_uid)
        )
        or exists (
          select 1 from public.listings l
          where l.host_auth_uid = user_auth_uid
            and l.status in ('published', 'approved')
        )
      )
    )
  );

drop policy if exists "notifications_update_own_read" on public.notifications;
create policy "notifications_update_own_read" on public.notifications
  for update
  to authenticated
  using (
    user_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
  )
  with check (
    user_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
    or public.admin_has_permission('commissions_finance')
  );

drop policy if exists "favorites_own_all" on public.favorites;
drop policy if exists "favorites_select_own_or_admin" on public.favorites;
drop policy if exists "favorites_insert_own" on public.favorites;
drop policy if exists "favorites_delete_own_or_admin" on public.favorites;

create policy "favorites_select_own_or_admin" on public.favorites
  for select
  to authenticated
  using (
    user_id = public.current_profile_id()
    or public.admin_has_permission('users_listings')
  );

create policy "favorites_insert_own" on public.favorites
  for insert
  to authenticated
  with check (
    user_id = public.current_profile_id()
  );

create policy "favorites_delete_own_or_admin" on public.favorites
  for delete
  to authenticated
  using (
    user_id = public.current_profile_id()
    or public.admin_has_permission('users_listings')
  );

drop policy if exists "push_subscriptions_select_own" on public.push_subscriptions;
create policy "push_subscriptions_select_own" on public.push_subscriptions
  for select
  to authenticated
  using (
    user_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
  );

drop policy if exists "push_subscriptions_delete_own" on public.push_subscriptions;
create policy "push_subscriptions_delete_own" on public.push_subscriptions
  for delete
  to authenticated
  using (
    user_auth_uid = auth.uid()
    or public.admin_has_permission('users_listings')
  );

-- 5k. advertising_campaigns & listing_promotions: replace `FOR ALL` with independent policies
drop policy if exists "ad_campaigns_admin_all" on public.advertising_campaigns;
drop policy if exists "ad_campaigns_admin_select" on public.advertising_campaigns;
drop policy if exists "ad_campaigns_admin_insert" on public.advertising_campaigns;
drop policy if exists "ad_campaigns_admin_update" on public.advertising_campaigns;
drop policy if exists "ad_campaigns_admin_delete" on public.advertising_campaigns;

create policy "ad_campaigns_admin_select" on public.advertising_campaigns
  for select
  to authenticated
  using (public.admin_has_permission('site_settings'));

create policy "ad_campaigns_admin_insert" on public.advertising_campaigns
  for insert
  to authenticated
  with check (public.admin_has_permission('site_settings'));

create policy "ad_campaigns_admin_update" on public.advertising_campaigns
  for update
  to authenticated
  using (public.admin_has_permission('site_settings'))
  with check (public.admin_has_permission('site_settings'));

create policy "ad_campaigns_admin_delete" on public.advertising_campaigns
  for delete
  to authenticated
  using (public.admin_has_permission('site_settings'));

drop policy if exists "listing_promotions_public_active_read" on public.listing_promotions;
drop policy if exists "listing_promotions_public_active_read_anon" on public.listing_promotions;
drop policy if exists "listing_promotions_public_active_read_authenticated" on public.listing_promotions;
drop policy if exists "listing_promotions_admin_write" on public.listing_promotions;
drop policy if exists "listing_promotions_admin_insert" on public.listing_promotions;
drop policy if exists "listing_promotions_admin_update" on public.listing_promotions;
drop policy if exists "listing_promotions_admin_delete" on public.listing_promotions;

create policy "listing_promotions_public_active_read_anon" on public.listing_promotions
  for select
  to anon
  using (status = 'active');

create policy "listing_promotions_public_active_read_authenticated" on public.listing_promotions
  for select
  to authenticated
  using (
    status = 'active'
    or public.admin_has_permission('site_settings')
    or public.admin_has_permission('users_listings')
  );

create policy "listing_promotions_admin_insert" on public.listing_promotions
  for insert
  to authenticated
  with check (
    public.admin_has_permission('site_settings')
    or public.admin_has_permission('users_listings')
  );

create policy "listing_promotions_admin_update" on public.listing_promotions
  for update
  to authenticated
  using (
    public.admin_has_permission('site_settings')
    or public.admin_has_permission('users_listings')
  )
  with check (
    public.admin_has_permission('site_settings')
    or public.admin_has_permission('users_listings')
  );

create policy "listing_promotions_admin_delete" on public.listing_promotions
  for delete
  to authenticated
  using (
    public.admin_has_permission('site_settings')
    or public.admin_has_permission('users_listings')
  );

-- 5l. Financial & commission tables: strictly `commissions_finance` with independent policies (NO DELETE on ledger/payments)
drop policy if exists "commission_entries_host_or_admin_read" on public.commission_entries;
create policy "commission_entries_host_or_admin_read" on public.commission_entries
  for select
  to authenticated
  using (
    host_auth_uid = auth.uid()
    or host_id = public.current_profile_id()
    or public.admin_has_permission('commissions_finance')
  );

drop policy if exists "commission_entries_admin_write" on public.commission_entries;
drop policy if exists "commission_entries_admin_insert" on public.commission_entries;
drop policy if exists "commission_entries_admin_update" on public.commission_entries;

create policy "commission_entries_admin_insert" on public.commission_entries
  for insert
  to authenticated
  with check (public.admin_has_permission('commissions_finance'));

create policy "commission_entries_admin_update" on public.commission_entries
  for update
  to authenticated
  using (public.admin_has_permission('commissions_finance'))
  with check (public.admin_has_permission('commissions_finance'));

drop policy if exists "commission_payments_host_or_admin_read" on public.commission_payments;
create policy "commission_payments_host_or_admin_read" on public.commission_payments
  for select
  to authenticated
  using (
    host_auth_uid = auth.uid()
    or host_id = public.current_profile_id()
    or public.admin_has_permission('commissions_finance')
  );

drop policy if exists "commission_payments_admin_insert" on public.commission_payments;
create policy "commission_payments_admin_insert" on public.commission_payments
  for insert
  to authenticated
  with check (public.admin_has_permission('commissions_finance'));

drop policy if exists "commission_rate_history_read" on public.commission_rate_history;
create policy "commission_rate_history_read" on public.commission_rate_history
  for select
  to authenticated
  using (
    public.admin_has_permission('commissions_finance')
    or (scope = 'host' and target_id = public.current_profile_id())
  );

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
    or host_id = public.current_profile_id()
    or exists (
      select 1 from public.profiles p
      where p.id = commission_payment_batches.host_id
        and (p.auth_user_id = auth.uid() or p.id = auth.uid()::text)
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
          or b.host_id = public.current_profile_id()
          or exists (
            select 1 from public.profiles p
            where p.id = b.host_id
              and (p.auth_user_id = auth.uid() or p.id = auth.uid()::text)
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
drop policy if exists "payments_admin_insert" on public.payments;
drop policy if exists "payments_admin_update" on public.payments;

create policy "payments_admin_insert" on public.payments
  for insert
  to authenticated
  with check (public.admin_has_permission('commissions_finance'));

create policy "payments_admin_update" on public.payments
  for update
  to authenticated
  using (public.admin_has_permission('commissions_finance'))
  with check (public.admin_has_permission('commissions_finance'));

drop policy if exists "payment_transactions_read_admin" on public.payment_transactions;
create policy "payment_transactions_read_admin" on public.payment_transactions
  for select
  to authenticated
  using (public.admin_has_permission('commissions_finance'));

drop policy if exists "payment_transactions_admin_write" on public.payment_transactions;
drop policy if exists "payment_transactions_admin_insert" on public.payment_transactions;
drop policy if exists "payment_transactions_admin_update" on public.payment_transactions;

create policy "payment_transactions_admin_insert" on public.payment_transactions
  for insert
  to authenticated
  with check (public.admin_has_permission('commissions_finance'));

create policy "payment_transactions_admin_update" on public.payment_transactions
  for update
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

drop policy if exists "owner_payouts_insert_host" on public.owner_payouts;
create policy "owner_payouts_insert_host" on public.owner_payouts
  for insert
  to authenticated
  with check (
    public.admin_has_permission('commissions_finance')
    or (
      auth.uid() is not null
      and host_auth_uid = auth.uid()
      and status = 'requested'
    )
  );

drop policy if exists "owner_payouts_update_admin" on public.owner_payouts;
create policy "owner_payouts_update_admin" on public.owner_payouts
  for update
  to authenticated
  using (public.admin_has_permission('commissions_finance'))
  with check (public.admin_has_permission('commissions_finance'));

drop policy if exists "platform_commissions_admin_write" on public.platform_commissions;
drop policy if exists "platform_commissions_admin_insert" on public.platform_commissions;
drop policy if exists "platform_commissions_admin_update" on public.platform_commissions;
drop policy if exists "platform_commissions_admin_delete" on public.platform_commissions;

create policy "platform_commissions_admin_insert" on public.platform_commissions
  for insert
  to authenticated
  with check (public.admin_has_permission('commissions_finance'));

create policy "platform_commissions_admin_update" on public.platform_commissions
  for update
  to authenticated
  using (public.admin_has_permission('commissions_finance'))
  with check (public.admin_has_permission('commissions_finance'));

create policy "platform_commissions_admin_delete" on public.platform_commissions
  for delete
  to authenticated
  using (public.admin_has_permission('commissions_finance'));

-- ============================================================================
-- SECTION 6: Granular Permission Enforcement in ALL Admin/Listing/Booking/Finance RPCs
-- ============================================================================

-- 6a. admin_delete_listing_safe -> requires `users_listings` AND strictly preserves
--     real booking, payment, and commission history via soft-delete
create or replace function public.admin_delete_listing_safe(
  p_listing_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_listing record;
  v_active_real_bookings integer := 0;
  v_real_history_records integer := 0;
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

  select
    id,
    title,
    host_id,
    status,
    deleted_at,
    coalesce(is_demo, false) as is_demo,
    coalesce(is_test, false) as is_test
  into v_listing
  from public.listings
  where id = p_listing_id
  for update;

  if not found then
    raise exception 'Об''єкт із таким ідентифікатором не знайдено'
      using errcode = 'P0002';
  end if;

  if v_listing.deleted_at is not null or v_listing.status = 'deleted' then
    return jsonb_build_object(
      'ok', true,
      'mode', 'already_deleted',
      'deleted_listing_id', p_listing_id,
      'deleted_bookings', 0,
      'deleted_payments', 0,
      'deleted_commission_entries', 0,
      'deleted_commission_payments', 0
    );
  end if;

  -- Block deleting a real listing that has active non-test bookings
  if not v_listing.is_demo and not v_listing.is_test then
    select count(*)
    into v_active_real_bookings
    from public.bookings b
    where b.listing_id = p_listing_id
      and b.status in ('pending', 'awaiting_payment', 'confirmed', 'checked_in', 'awaiting_stay_confirmation')
      and coalesce(b.is_test, false) = false
      and coalesce(b.is_demo, false) = false;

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
    order by case when auth_user_id = auth.uid() then 0 else 1 end
    limit 1;
  end if;

  -- Preserve ALL real booking, payment, and commission history on non-demo/non-test listings via soft-delete
  if not v_listing.is_demo and not v_listing.is_test then
    select
      (select count(*) from public.bookings b where b.listing_id = p_listing_id and coalesce(b.is_test, false) = false and coalesce(b.is_demo, false) = false)
      + (select count(*) from public.payments p where p.listing_id = p_listing_id and coalesce(p.is_test, false) = false)
      + (select count(*) from public.commission_entries ce where ce.listing_id = p_listing_id and coalesce(ce.is_test, false) = false)
    into v_real_history_records;

    if v_real_history_records > 0 then
      delete from public.favorites where listing_id = p_listing_id;
      delete from public.availability where listing_id = p_listing_id and status = 'blocked';

      update public.listings
      set status = 'deleted',
          deleted_at = now(),
          deleted_by = coalesce(v_actor_id, auth.uid()::text, 'admin'),
          paused_by = '',
          updated_at = now(),
          history = coalesce(history, '[]'::jsonb) || jsonb_build_array(
            jsonb_build_object(
              'at', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
              'actor', coalesce(v_actor_name, 'Адміністратор'),
              'action', 'Адміністратор видалив об''єкт (історію бронювань та платежів збережено)',
              'note', ''
            )
          )
      where id = p_listing_id;

      insert into public.admin_logs (
        id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result, metadata
      ) values (
        'au-del-' || replace(gen_random_uuid()::text, '-', ''),
        coalesce(v_actor_id, auth.uid()::text, 'admin'),
        auth.uid(),
        coalesce(v_actor_name, 'Адміністратор'),
        'М''яко видалив об''єкт (архів історії збережено)',
        'listing',
        p_listing_id,
        'success',
        jsonb_build_object(
          'title', v_listing.title,
          'host_id', v_listing.host_id,
          'mode', 'soft_deleted',
          'preserved_history_records', v_real_history_records
        )
      );

      return jsonb_build_object(
        'ok', true,
        'mode', 'soft_deleted',
        'deleted_listing_id', p_listing_id,
        'preserved_history_records', v_real_history_records,
        'deleted_bookings', 0,
        'deleted_payments', 0,
        'deleted_commission_entries', 0,
        'deleted_commission_payments', 0
      );
    end if;
  end if;

  -- Demo/test listing OR real listing with zero real history: clean physical removal of test/demo records only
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

  delete from public.payment_transactions
  where booking_id in (select id from public.bookings where listing_id = p_listing_id)
     or payment_id in (
       select id from public.payments
       where listing_id = p_listing_id
          or booking_id in (select id from public.bookings where listing_id = p_listing_id)
     );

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
      'mode', 'hard_deleted',
      'was_demo', v_listing.is_demo,
      'deleted_bookings', v_deleted_bookings,
      'deleted_payments', v_deleted_payments,
      'deleted_commission_entries', v_deleted_comm_entries,
      'deleted_commission_payments', v_deleted_comm_payments
    )
  );

  return jsonb_build_object(
    'ok', true,
    'mode', 'hard_deleted',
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

-- 6b. host_archive_listing & host_delete_listing_safe -> non-owner admin access requires `users_listings`
create or replace function public.host_archive_listing(
  p_listing_id text,
  p_archive boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_can_admin_listings boolean := (
    coalesce(auth.role(), '') = 'service_role'
    or public.admin_has_permission('users_listings')
  );
  v_listing record;
  v_owns boolean := false;
  v_active_bookings integer := 0;
  v_next_status text;
  v_action_label text;
  v_actor_name text := 'Власник';
begin
  if v_uid is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Потрібна авторизація для керування об''єктом'
      using errcode = '42501';
  end if;

  if p_listing_id is null or btrim(p_listing_id) = '' then
    raise exception 'Не вказано ідентифікатор об''єкта'
      using errcode = '22023';
  end if;

  select *
  into v_listing
  from public.listings
  where id = p_listing_id
    and deleted_at is null
    and status <> 'deleted'
  for update;

  if not found then
    raise exception 'Об''єкт не знайдено або його вже видалено'
      using errcode = 'P0002';
  end if;

  if v_uid is not null then
    v_owns := (v_listing.host_auth_uid = v_uid)
      or exists (
        select 1 from public.profiles p
        where p.id = v_listing.host_id
          and (p.auth_user_id = v_uid or p.id = v_uid::text)
      );
  end if;

  if not v_can_admin_listings and (not v_owns or coalesce(v_listing.is_demo, false)) then
    raise exception 'У вас немає прав для зміни статусу цього об''єкта'
      using errcode = '42501';
  end if;

  if not v_can_admin_listings and v_listing.status = 'blocked' then
    raise exception 'Заблоковане оголошення може змінити або відновити лише адміністратор'
      using errcode = '42501';
  end if;

  if not v_can_admin_listings and not p_archive and v_listing.status = 'paused' and coalesce(v_listing.paused_by, '') = 'admin' then
    raise exception 'Оголошення призупинено адміністратором і потребує перевірки перед відновленням'
      using errcode = '42501';
  end if;

  if p_archive then
    select count(*)
    into v_active_bookings
    from public.bookings b
    where b.listing_id = p_listing_id
      and b.status in ('pending', 'awaiting_payment', 'confirmed', 'checked_in', 'awaiting_stay_confirmation')
      and coalesce(b.is_test, false) = false;

    if v_active_bookings > 0 then
      raise exception 'Неможливо перемістити в архів об''єкт із активними бронюваннями (% шт.). Спочатку завершіть або скасуйте їх.',
        v_active_bookings
        using errcode = '23503';
    end if;

    v_next_status := 'archived';
    v_action_label := 'Власник перемістив об''єкт в архів';
  else
    v_next_status := 'published';
    v_action_label := 'Власник відновив об''єкт з архіву';
  end if;

  if v_uid is not null then
    select coalesce(nullif(btrim(full_name), ''), email, 'Власник')
    into v_actor_name
    from public.profiles
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
    limit 1;
  end if;

  update public.listings
     set status = v_next_status,
         paused_by = '',
         updated_at = now(),
         history = coalesce(history, '[]'::jsonb) || jsonb_build_array(
           jsonb_build_object(
             'at', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
             'actor', coalesce(v_actor_name, 'Власник'),
             'action', v_action_label,
             'note', ''
           )
         )
   where id = p_listing_id;

  return jsonb_build_object(
    'ok', true,
    'listing_id', p_listing_id,
    'status', v_next_status
  );
end;
$$;

revoke all on function public.host_archive_listing(text, boolean) from public, anon;
grant execute on function public.host_archive_listing(text, boolean) to authenticated, service_role;

create or replace function public.host_delete_listing_safe(
  p_listing_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_can_admin_listings boolean := (
    coalesce(auth.role(), '') = 'service_role'
    or public.admin_has_permission('users_listings')
  );
  v_listing record;
  v_owns boolean := false;
  v_active_bookings integer := 0;
  v_history_records integer := 0;
  v_actor_name text := 'Власник';
begin
  if v_uid is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Потрібна авторизація для видалення об''єкта'
      using errcode = '42501';
  end if;

  if p_listing_id is null or btrim(p_listing_id) = '' then
    raise exception 'Не вказано ідентифікатор об''єкта'
      using errcode = '22023';
  end if;

  select *
  into v_listing
  from public.listings
  where id = p_listing_id
  for update;

  if not found or v_listing.deleted_at is not null or v_listing.status = 'deleted' then
    return jsonb_build_object(
      'ok', true,
      'mode', 'already_deleted',
      'deleted_listing_id', p_listing_id
    );
  end if;

  if v_uid is not null then
    v_owns := (v_listing.host_auth_uid = v_uid)
      or exists (
        select 1 from public.profiles p
        where p.id = v_listing.host_id
          and (p.auth_user_id = v_uid or p.id = v_uid::text)
      );
  end if;

  if not v_can_admin_listings and (not v_owns or coalesce(v_listing.is_demo, false)) then
    raise exception 'У вас немає прав для видалення цього об''єкта'
      using errcode = '42501';
  end if;

  select count(*)
  into v_active_bookings
  from public.bookings b
  where b.listing_id = p_listing_id
    and b.status in ('pending', 'awaiting_payment', 'confirmed', 'checked_in', 'awaiting_stay_confirmation')
    and coalesce(b.is_test, false) = false;

  if v_active_bookings > 0 then
    raise exception 'Неможливо видалити об''єкт із активними бронюваннями (% шт.). Спочатку завершіть або скасуйте їх.',
      v_active_bookings
      using errcode = '23503';
  end if;

  select
    (select count(*) from public.bookings where listing_id = p_listing_id)
    + (select count(*) from public.payments where listing_id = p_listing_id)
  into v_history_records;

  if to_regclass('public.commission_entries') is not null then
    v_history_records := v_history_records + (
      select count(*) from public.commission_entries where listing_id = p_listing_id
    );
  end if;

  if v_uid is not null then
    select coalesce(nullif(btrim(full_name), ''), email, 'Власник')
    into v_actor_name
    from public.profiles
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
    limit 1;
  end if;

  if v_history_records > 0 then
    delete from public.favorites where listing_id = p_listing_id;
    delete from public.availability where listing_id = p_listing_id and status = 'blocked';

    update public.listings
       set status = 'deleted',
           deleted_at = now(),
           deleted_by = coalesce(v_uid::text, 'service_role'),
           paused_by = '',
           updated_at = now(),
           history = coalesce(history, '[]'::jsonb) || jsonb_build_array(
             jsonb_build_object(
               'at', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
               'actor', coalesce(v_actor_name, 'Власник'),
               'action', 'Власник видалив об''єкт (архів історії збережено)',
               'note', ''
             )
           )
     where id = p_listing_id;

    return jsonb_build_object(
      'ok', true,
      'mode', 'soft_deleted',
      'deleted_listing_id', p_listing_id,
      'preserved_history_records', v_history_records
    );
  end if;

  delete from public.listings
  where id = p_listing_id;

  return jsonb_build_object(
    'ok', true,
    'mode', 'hard_deleted',
    'deleted_listing_id', p_listing_id,
    'preserved_history_records', 0
  );
end;
$$;

revoke all on function public.host_delete_listing_safe(text) from public, anon;
grant execute on function public.host_delete_listing_safe(text) to authenticated, service_role;

-- 6c. cleanup_test_data_atomic -> requires `site_settings` (strictly is_test = true records ONLY)
create or replace function public.cleanup_test_data_atomic()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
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

  -- Remove test-only commission records first so FK ON DELETE RESTRICT never blocks test cleanup
  if to_regclass('public.commission_payments') is not null then
    delete from public.commission_payments
    where booking_id in (select id from public.bookings where is_test = true)
       or commission_entry_id in (select id from public.commission_entries where is_test = true);
  end if;

  if to_regclass('public.commission_entries') is not null then
    delete from public.commission_entries
    where is_test = true
       or booking_id in (select id from public.bookings where is_test = true)
       or listing_id in (select id from public.listings where is_test = true);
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

-- 6d. confirm_booking_payment_atomic & submit_booking_pay_atomic -> require `commissions_finance`
create or replace function public.confirm_booking_payment_atomic(
  p_booking_id text,
  p_order_id text,
  p_provider text,
  p_mode text,
  p_transaction_ref text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_booking public.bookings%rowtype;
  v_updated public.bookings%rowtype;
  v_day date;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав: потрібен доступ до «Комісії та фінансові налаштування»'
      using errcode = '42501';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання не знайдено' using errcode = 'P0002';
  end if;

  perform set_config('rovvela.trusted_booking_rpc', '1', true);
  update public.bookings
  set status = case when status in ('awaiting_payment', 'pending') then 'confirmed' else status end,
      payment_status = 'paid',
      payment_order_id = p_order_id,
      payment_provider = p_provider,
      payment_mode = case when v_booking.is_test then 'test' else p_mode end,
      updated_at = now()
  where id = p_booking_id
  returning * into v_updated;
  perform set_config('rovvela.trusted_booking_rpc', '', true);

  update public.payments
  set status = 'paid',
      webhook_verified = true,
      transaction_ref = coalesce(p_transaction_ref, transaction_ref),
      updated_at = now()
  where order_id = p_order_id;

  if not coalesce(v_booking.is_test, false) then
    v_day := v_booking.check_in;
    while v_day < v_booking.check_out loop
      insert into public.availability (listing_id, day, status, booking_id, host_auth_uid)
      values (v_booking.listing_id, v_day, 'booked', v_booking.id, v_booking.host_auth_uid)
      on conflict (listing_id, day) do update
        set status = 'booked',
            booking_id = excluded.booking_id;
      v_day := v_day + 1;
    end loop;
  end if;

  return v_updated;
end;
$$;

revoke all on function public.confirm_booking_payment_atomic(text, text, text, text, text) from public, anon;
grant execute on function public.confirm_booking_payment_atomic(text, text, text, text, text) to authenticated, service_role;

create or replace function public.submit_booking_pay_atomic(
  p_booking_id text,
  p_order_id text,
  p_provider text,
  p_mode text,
  p_transaction_ref text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  return public.confirm_booking_payment_atomic(
    p_booking_id,
    p_order_id,
    p_provider,
    p_mode,
    p_transaction_ref
  );
end;
$$;

revoke all on function public.submit_booking_pay_atomic(text, text, text, text, text) from public, anon;
grant execute on function public.submit_booking_pay_atomic(text, text, text, text, text) to authenticated, service_role;

-- 6e. cancel_booking_atomic -> non-party admin needs `users_listings` or `commissions_finance`;
--     financial refunds (`p_refund_amount > 0` / `p_refund_ref`) strictly require `service_role` or `commissions_finance`
create or replace function public.cancel_booking_atomic(
  p_booking_id text,
  p_refund_amount numeric default 0,
  p_refund_ref text default null,
  p_refund_reason text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_is_service boolean := (coalesce(auth.role(), '') = 'service_role');
  v_booking public.bookings%rowtype;
  v_updated public.bookings%rowtype;
  v_next_payment_status text;
  v_is_party boolean := false;
begin
  if v_uid is null and not v_is_service then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання не знайдено' using errcode = 'P0002';
  end if;

  v_is_party := (
    v_uid is not null
    and (v_booking.traveler_auth_uid = v_uid or v_booking.host_auth_uid = v_uid)
  );

  if not v_is_service
     and not v_is_party
     and not public.admin_has_permission('users_listings')
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав для скасування цього бронювання'
      using errcode = '42501';
  end if;

  if (coalesce(p_refund_amount, 0) > 0 or nullif(trim(coalesce(p_refund_ref, '')), '') is not null)
     and not v_is_service
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав: повернення коштів потребує доступу до «Комісії та фінансові налаштування»'
      using errcode = '42501';
  end if;

  if v_booking.status in ('completed', 'no_show', 'early_checkout')
     and not v_is_service
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Завершене бронювання неможливо скасувати напряму'
      using errcode = '22023';
  end if;

  v_next_payment_status := v_booking.payment_status;
  if coalesce(p_refund_amount, 0) > 0 then
    v_next_payment_status := case
      when p_refund_amount >= v_booking.total_amount then 'refunded'
      else 'partial_refund'
    end;
  end if;

  perform set_config('rovvela.trusted_booking_rpc', '1', true);
  update public.bookings
  set status = 'cancelled',
      payment_status = v_next_payment_status,
      refund_amount = greatest(coalesce(refund_amount, 0), coalesce(p_refund_amount, 0)),
      refund_ref = coalesce(p_refund_ref, refund_ref),
      refund_reason = coalesce(p_refund_reason, refund_reason),
      updated_at = now()
  where id = p_booking_id
  returning * into v_updated;
  perform set_config('rovvela.trusted_booking_rpc', '', true);

  delete from public.availability
  where booking_id = p_booking_id and status = 'booked';

  return v_updated;
end;
$$;

revoke all on function public.cancel_booking_atomic(text, numeric, text, text) from public, anon;
grant execute on function public.cancel_booking_atomic(text, numeric, text, text) to authenticated, service_role;

-- 6f. Booking lifecycle RPCs (confirm/reject/checkin/stay-confirmation/payment-status/open-dispute)
--     Replace raw `public.is_admin()` with exact granular permission checks
create or replace function public.confirm_booking_atomic(
  p_booking_id text
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_actor_name text := '';
  v_day date;
  v_conflict_count int;
begin
  if v_uid is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Потрібна авторизація для підтвердження бронювання' using errcode = '42501';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання не знайдено' using errcode = 'P0002';
  end if;

  if coalesce(auth.role(), '') <> 'service_role'
     and v_booking.host_auth_uid is distinct from v_uid
     and not public.admin_has_permission('users_listings') then
    raise exception 'Недостатньо прав для підтвердження цього бронювання' using errcode = '42501';
  end if;

  if v_booking.status in ('cancelled', 'rejected', 'completed', 'no_show', 'early_checkout') then
    raise exception 'Неможливо підтвердити закрите, скасоване або відхилене бронювання' using errcode = '22023';
  end if;

  if v_booking.status = 'confirmed' then
    return v_booking;
  end if;

  perform 1 from public.listings where id = v_booking.listing_id for update;

  if coalesce(v_booking.is_test, false) = false then
    select count(*) into v_conflict_count
    from public.availability
    where listing_id = v_booking.listing_id
      and status = 'blocked'
      and day >= v_booking.check_in
      and day < v_booking.check_out;
    if v_conflict_count > 0 then
      raise exception 'Частина обраних дат закрита власником у календарі' using errcode = '22023';
    end if;

    select count(*) into v_conflict_count
    from public.bookings
    where listing_id = v_booking.listing_id
      and id <> v_booking.id
      and coalesce(is_demo, false) = false
      and coalesce(is_test, false) = false
      and status in ('confirmed', 'checked_in')
      and check_in < v_booking.check_out
      and check_out > v_booking.check_in;
    if v_conflict_count > 0 then
      raise exception 'Ці дати вже зайняті іншим підтвердженим бронюванням' using errcode = '22023';
    end if;
  end if;

  if v_uid is not null then
    select coalesce(full_name, email, '') into v_actor_name
    from public.profiles
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
    limit 1;
  end if;

  perform set_config('rovvela.trusted_booking_rpc', '1', true);
  update public.bookings
  set status = 'confirmed',
      expires_at = null,
      lifecycle_events = public.append_booking_lifecycle_event_json(
        lifecycle_events,
        'booking_confirmed',
        case when v_booking.host_auth_uid = v_uid then 'host' else 'admin' end,
        coalesce(v_uid::text, 'service_role'),
        coalesce(nullif(v_actor_name, ''), 'Адміністратор'),
        'Підтверджено заявку на бронювання',
        '{}'::jsonb
      ),
      updated_at = now()
  where id = p_booking_id
  returning * into v_booking;
  perform set_config('rovvela.trusted_booking_rpc', '', true);

  if coalesce(v_booking.is_test, false) = false then
    v_day := v_booking.check_in;
    while v_day < v_booking.check_out loop
      insert into public.availability (listing_id, day, status, booking_id, host_auth_uid, reason)
      values (v_booking.listing_id, v_day, 'booked', v_booking.id, v_booking.host_auth_uid, '')
      on conflict (listing_id, day) do update
        set status = 'booked',
            booking_id = excluded.booking_id,
            host_auth_uid = excluded.host_auth_uid,
            reason = '';
      v_day := v_day + 1;
    end loop;
  end if;

  return v_booking;
end;
$$;

revoke all on function public.confirm_booking_atomic(text) from public, anon;
grant execute on function public.confirm_booking_atomic(text) to authenticated, service_role;

create or replace function public.reject_booking_atomic(
  p_booking_id text,
  p_reason text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_actor_name text := '';
  v_clean_reason text := coalesce(nullif(trim(p_reason), ''), 'Відхилено власником');
begin
  if v_uid is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Потрібна авторизація для відхилення бронювання' using errcode = '42501';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання не знайдено' using errcode = 'P0002';
  end if;

  if coalesce(auth.role(), '') <> 'service_role'
     and v_booking.host_auth_uid is distinct from v_uid
     and not public.admin_has_permission('users_listings') then
    raise exception 'Недостатньо прав для відхилення цього бронювання' using errcode = '42501';
  end if;

  if v_booking.status in ('completed', 'cancelled', 'no_show', 'early_checkout')
     and coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('users_listings') then
    raise exception 'Закрите або скасоване бронювання неможливо відхилити' using errcode = '22023';
  end if;

  if v_booking.status = 'rejected' then
    return v_booking;
  end if;

  if v_uid is not null then
    select coalesce(full_name, email, '') into v_actor_name
    from public.profiles
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
    limit 1;
  end if;

  perform set_config('rovvela.trusted_booking_rpc', '1', true);
  update public.bookings
  set status = 'rejected',
      refund_reason = v_clean_reason,
      expires_at = null,
      lifecycle_events = public.append_booking_lifecycle_event_json(
        lifecycle_events,
        'booking_rejected',
        case when v_booking.host_auth_uid = v_uid then 'host' else 'admin' end,
        coalesce(v_uid::text, 'service_role'),
        coalesce(nullif(v_actor_name, ''), 'Адміністратор'),
        v_clean_reason,
        '{}'::jsonb
      ),
      updated_at = now()
  where id = p_booking_id
  returning * into v_booking;
  perform set_config('rovvela.trusted_booking_rpc', '', true);

  delete from public.availability
  where booking_id = p_booking_id
    and status = 'booked';

  return v_booking;
end;
$$;

revoke all on function public.reject_booking_atomic(text, text) from public, anon;
grant execute on function public.reject_booking_atomic(text, text) to authenticated, service_role;

create or replace function public.mark_booking_checked_in_atomic(p_booking_id text)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_updated public.bookings%rowtype;
begin
  if v_uid is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання не знайдено' using errcode = 'P0002';
  end if;

  if coalesce(auth.role(), '') <> 'service_role'
     and v_booking.host_auth_uid is distinct from v_uid
     and not public.admin_has_permission('users_listings') then
    raise exception 'Підтвердити заселення може лише власник об''єкта або уповноважений адміністратор'
      using errcode = '42501';
  end if;

  if v_booking.status not in ('confirmed', 'checked_in') then
    raise exception 'Заселення можна позначити лише для підтвердженого бронювання' using errcode = '22023';
  end if;

  perform set_config('rovvela.trusted_booking_rpc', '1', true);
  update public.bookings
  set status = 'checked_in',
      checked_in_at = coalesce(checked_in_at, now()),
      updated_at = now()
  where id = p_booking_id
  returning * into v_updated;
  perform set_config('rovvela.trusted_booking_rpc', '', true);

  return v_updated;
end;
$$;

revoke all on function public.mark_booking_checked_in_atomic(text) from public, anon;
grant execute on function public.mark_booking_checked_in_atomic(text) to authenticated, service_role;

create or replace function public.open_booking_dispute_atomic(
  p_booking_id text,
  p_dispute_type text,
  p_reason text
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_updated public.bookings%rowtype;
begin
  if v_uid is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_dispute_type not in ('payment', 'stay', 'cancellation', 'other') then
    raise exception 'Некоректний тип спору' using errcode = '22023';
  end if;

  if length(trim(coalesce(p_reason, ''))) < 5 then
    raise exception 'Опишіть причину спору (щонайменше 5 символів)' using errcode = '22023';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання не знайдено' using errcode = 'P0002';
  end if;

  if coalesce(auth.role(), '') <> 'service_role'
     and v_booking.traveler_auth_uid is distinct from v_uid
     and v_booking.host_auth_uid is distinct from v_uid
     and not public.admin_has_permission('users_listings')
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав для відкриття спору за цим бронюванням'
      using errcode = '42501';
  end if;

  perform set_config('rovvela.trusted_booking_rpc', '1', true);
  update public.bookings
  set status = 'needs_review',
      host_payment_status = case when p_dispute_type = 'payment' then 'disputed' else host_payment_status end,
      dispute_type = p_dispute_type,
      dispute_reason = trim(p_reason),
      dispute_opened_at = coalesce(dispute_opened_at, now()),
      updated_at = now()
  where id = p_booking_id
  returning * into v_updated;
  perform set_config('rovvela.trusted_booking_rpc', '', true);

  update public.commission_entries
  set status = case when status in ('accrued', 'overdue') then 'disputed' else status end,
      updated_at = now()
  where booking_id = p_booking_id;

  return v_updated;
end;
$$;

revoke all on function public.open_booking_dispute_atomic(text, text, text) from public, anon;
grant execute on function public.open_booking_dispute_atomic(text, text, text) to authenticated, service_role;

create or replace function public.submit_stay_confirmation_atomic(
  p_booking_id text,
  p_outcome text,
  p_note text default '',
  p_actual_nights integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_commission public.commission_entries%rowtype;
  v_actor_name text := '';
  v_clean_note text := trim(coalesce(p_note, ''));
  v_had_commission boolean := false;
  v_commission_created boolean := false;
  v_events jsonb;
  v_next_status text;
  v_checkout_at timestamptz;
  v_listing_title text;
begin
  if v_uid is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Потрібна авторизація для підтвердження проживання.' using errcode = '42501';
  end if;

  if p_outcome not in ('confirmed', 'no_show') then
    raise exception 'Доступні лише два підсумки: «Проживання відбулося» (confirmed) або «Проживання не відбулося» (no_show).'
      using errcode = '22023';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання % не знайдено.', p_booking_id using errcode = 'P0002';
  end if;

  if coalesce(auth.role(), '') <> 'service_role'
     and (v_booking.host_auth_uid is null or v_booking.host_auth_uid <> v_uid)
     and not public.admin_has_permission('users_listings')
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Підтвердити факт проживання після виїзду може лише власник житла або уповноважений адміністратор.'
      using errcode = '42501';
  end if;

  if v_booking.status = 'completed'
     and v_booking.host_stay_confirmation = 'confirmed'
     and p_outcome = 'confirmed' then
    select * into v_commission from public.commission_entries where booking_id = p_booking_id limit 1;
    return jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'bookingId', p_booking_id,
      'status', v_booking.status,
      'hostStayConfirmation', v_booking.host_stay_confirmation,
      'commissionAccrued', false,
      'commissionEntryId', v_commission.id,
      'booking', to_jsonb(v_booking),
      'commission', case when v_commission.id is not null then to_jsonb(v_commission) else null end
    );
  end if;

  if v_booking.status = 'no_show' and p_outcome = 'no_show' then
    return jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'bookingId', p_booking_id,
      'status', v_booking.status,
      'hostStayConfirmation', v_booking.host_stay_confirmation,
      'commissionAccrued', false,
      'commissionEntryId', null,
      'booking', to_jsonb(v_booking),
      'commission', null
    );
  end if;

  if v_booking.status in ('cancelled', 'rejected', 'no_show', 'early_checkout') then
    raise exception 'Це бронювання вже закрито.' using errcode = '22023';
  end if;

  if v_booking.status = 'completed'
     and p_outcome = 'no_show'
     and (v_booking.host_stay_confirmation = 'confirmed' or v_booking.stay_verified_at is not null) then
    raise exception 'Факт проживання вже підтверджено. Для оскарження відкрийте спір.'
      using errcode = '22023';
  end if;

  if v_booking.status in ('pending', 'awaiting_payment') then
    raise exception 'Підтвердити проживання можна лише для підтвердженого бронювання.'
      using errcode = '22023';
  end if;

  if v_booking.dispute_opened_at is not null and v_booking.dispute_resolved_at is null then
    raise exception 'За бронюванням відкрито спір. Очікується рішення адміністратора.'
      using errcode = '22023';
  end if;

  v_checkout_at := coalesce(
    v_booking.checkout_at,
    public.compute_booking_checkout_at(v_booking.check_out, v_booking.check_out_time, v_booking.timezone)
  );
  if now() < v_checkout_at then
    raise exception 'Підтвердити факт проживання можна лише після настання часу виїзду (%).', v_checkout_at
      using errcode = '22023';
  end if;

  if v_uid is not null then
    select coalesce(nullif(trim(full_name), ''), nullif(trim(email), ''), 'Власник') into v_actor_name
    from public.profiles
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
    limit 1;
  end if;
  v_actor_name := coalesce(nullif(v_actor_name, ''), 'Власник');

  select coalesce(title, 'Об''єкт') into v_listing_title
  from public.listings
  where id = v_booking.listing_id
  limit 1;

  select exists(
    select 1 from public.commission_entries where booking_id = p_booking_id
  ) into v_had_commission;

  v_events := v_booking.lifecycle_events;

  if p_outcome = 'confirmed' then
    v_next_status := 'completed';
    v_events := public.append_booking_lifecycle_event_json(
      v_events,
      'host_stay_confirmed',
      case when v_booking.host_auth_uid = v_uid then 'host' else 'admin' end,
      coalesce(v_uid::text, 'service_role'),
      v_actor_name,
      coalesce(nullif(v_clean_note, ''), 'Власник підтвердив фактичне проживання'),
      jsonb_build_object('outcome', 'confirmed')
    );

    perform set_config('rovvela.trusted_booking_rpc', '1', true);
    update public.bookings
    set
      status = 'completed',
      completed_at = coalesce(completed_at, now()),
      host_stay_confirmation = 'confirmed',
      host_stay_confirmed_at = now(),
      host_stay_note = v_clean_note,
      stay_verified_at = coalesce(stay_verified_at, now()),
      stay_verified_by = coalesce(stay_verified_by, 'host'),
      commission_eligible = true,
      lifecycle_events = v_events,
      updated_at = now()
    where id = p_booking_id
    returning * into v_booking;

    if not coalesce(v_booking.is_test, false) and not coalesce(v_booking.is_demo, false) then
      v_commission := public.accrue_commission_for_booking_internal(v_booking, v_booking.actual_total_amount);
      v_commission_created := (not v_had_commission and v_commission.id is not null);
      if v_commission_created then
        update public.bookings
        set lifecycle_events = public.append_booking_lifecycle_event_json(
          lifecycle_events,
          'commission_accrued',
          'system',
          'system',
          'ROVVELA',
          'Нараховано комісію ROVVELA (' || v_commission.commission_amount || ' ' || v_commission.currency || ', ' || v_commission.commission_pct || '%)',
          jsonb_build_object(
            'commissionEntryId', v_commission.id,
            'commissionAmount', v_commission.commission_amount,
            'commissionPct', v_commission.commission_pct,
            'currency', v_commission.currency
          )
        )
        where id = p_booking_id
        returning * into v_booking;

        insert into public.notifications (
          id, user_id, user_auth_uid, role, event, title, body, channel, email_status, is_read, link, booking_id, dedupe_key, is_test, created_at
        ) values (
          'ntf_comm_' || v_booking.id,
          v_booking.host_id,
          v_booking.host_auth_uid,
          'host',
          'commission_accrued',
          'Нараховано комісію за ' || v_booking.id,
          'Фактичне проживання в «' || v_listing_title || '» підтверджено. Нараховано комісію ROVVELA ' || v_commission.commission_amount::text || ' ' || v_commission.currency || ' (' || v_commission.commission_pct::text || '%). Сплатити до ' || v_commission.due_at::date::text || '.',
          'in_app',
          'not_applicable',
          false,
          '/host/commissions?booking=' || v_booking.id,
          v_booking.id,
          'commission_accrued:host:' || v_booking.id,
          false,
          now()
        ) on conflict do nothing;
      end if;
    end if;
    perform set_config('rovvela.trusted_booking_rpc', '', true);
  else
    v_next_status := 'no_show';
    v_events := public.append_booking_lifecycle_event_json(
      v_events,
      'booking_no_show',
      case when v_booking.host_auth_uid = v_uid then 'host' else 'admin' end,
      coalesce(v_uid::text, 'service_role'),
      v_actor_name,
      coalesce(nullif(v_clean_note, ''), 'Власник зазначив, що проживання не відбулося (no-show). Комісія не нараховується.'),
      jsonb_build_object('outcome', 'no_show')
    );

    perform set_config('rovvela.trusted_booking_rpc', '1', true);
    update public.bookings
    set
      status = 'no_show',
      host_stay_confirmation = 'no_show',
      host_stay_confirmed_at = now(),
      host_stay_note = coalesce(nullif(v_clean_note, ''), 'Проживання не відбулося'),
      commission_eligible = false,
      host_payment_status = case
        when host_payment_status = 'awaiting_onsite' then 'unconfirmed'
        else host_payment_status
      end,
      lifecycle_events = v_events,
      updated_at = now()
    where id = p_booking_id
    returning * into v_booking;
    perform set_config('rovvela.trusted_booking_rpc', '', true);

    delete from public.availability
    where booking_id = p_booking_id
      and status = 'booked';
  end if;

  return jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'bookingId', p_booking_id,
    'status', v_next_status,
    'hostStayConfirmation', v_booking.host_stay_confirmation,
    'commissionAccrued', v_commission_created,
    'commissionEntryId', v_commission.id,
    'booking', to_jsonb(v_booking),
    'commission', case when v_commission.id is not null then to_jsonb(v_commission) else null end
  );
end;
$$;

revoke all on function public.submit_stay_confirmation_atomic(text, text, text, integer) from public, anon;
grant execute on function public.submit_stay_confirmation_atomic(text, text, text, integer) to authenticated, service_role;

create or replace function public.update_host_payment_status_atomic(
  p_booking_id text,
  p_status text,
  p_note text default ''
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_updated public.bookings%rowtype;
  v_commission public.commission_entries%rowtype;
  v_is_host boolean;
  v_is_traveler boolean;
  v_checkout_at timestamptz;
begin
  if v_uid is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_status not in ('awaiting_onsite', 'owner_confirmed', 'unconfirmed', 'disputed') then
    raise exception 'Некоректний статус прямої оплати.' using errcode = '22023';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання не знайдено.' using errcode = 'P0002';
  end if;

  v_is_host := (v_booking.host_auth_uid = v_uid);
  v_is_traveler := (v_booking.traveler_auth_uid = v_uid);

  if coalesce(auth.role(), '') <> 'service_role' then
    if p_status = 'disputed' then
      if not v_is_host
         and not v_is_traveler
         and not public.admin_has_permission('users_listings')
         and not public.admin_has_permission('commissions_finance') then
        raise exception 'Недостатньо прав для відкриття спору по оплаті.' using errcode = '42501';
      end if;
    elsif not v_is_host and not public.admin_has_permission('commissions_finance') then
      raise exception 'Позначати статус отримання оплати на місці може лише власник об''єкта або фінансовий адміністратор.'
        using errcode = '42501';
    end if;
  end if;

  perform set_config('rovvela.trusted_booking_rpc', '1', true);
  update public.bookings
  set host_payment_status = p_status,
      host_payment_marked_at = now(),
      host_payment_note = coalesce(nullif(trim(p_note), ''), host_payment_note),
      stay_verified_at = case
        when p_status = 'owner_confirmed'
             and status not in ('cancelled', 'rejected', 'no_show', 'needs_review')
             and coalesce(host_stay_confirmation, 'pending') not in ('no_show', 'issue')
          then coalesce(stay_verified_at, now())
        else stay_verified_at
      end,
      stay_verified_by = case
        when p_status = 'owner_confirmed'
             and status not in ('cancelled', 'rejected', 'no_show', 'needs_review')
             and coalesce(host_stay_confirmation, 'pending') not in ('no_show', 'issue')
          then coalesce(stay_verified_by, 'host_payment')
        else stay_verified_by
      end,
      commission_eligible = case
        when p_status = 'owner_confirmed'
             and status not in ('cancelled', 'rejected', 'no_show', 'needs_review')
             and coalesce(host_stay_confirmation, 'pending') not in ('no_show', 'issue')
          then coalesce(commission_eligible, true)
        when p_status = 'disputed'
          then null
        else commission_eligible
      end,
      status = case when p_status = 'disputed' and status not in ('cancelled', 'rejected') then 'needs_review' else status end,
      dispute_type = case when p_status = 'disputed' then coalesce(dispute_type, 'payment') else dispute_type end,
      dispute_reason = case when p_status = 'disputed' and trim(coalesce(p_note, '')) <> '' then trim(p_note) else dispute_reason end,
      dispute_opened_at = case when p_status = 'disputed' then coalesce(dispute_opened_at, now()) else dispute_opened_at end,
      updated_at = now()
  where id = p_booking_id
  returning * into v_updated;

  if p_status = 'disputed' then
    update public.commission_entries
    set status = case when status in ('accrued', 'overdue') then 'disputed' else status end,
        updated_at = now()
    where booking_id = p_booking_id;
  elsif p_status = 'owner_confirmed' and v_updated.status = 'completed' then
    v_checkout_at := coalesce(
      v_updated.checkout_at,
      public.compute_booking_checkout_at(v_updated.check_out, v_updated.check_out_time, v_updated.timezone)
    );
    if now() >= v_checkout_at then
      v_commission := public.accrue_commission_for_booking_internal(v_updated, v_updated.actual_total_amount);
    end if;
  end if;
  perform set_config('rovvela.trusted_booking_rpc', '', true);

  return v_updated;
end;
$$;

revoke all on function public.update_host_payment_status_atomic(text, text, text) from public, anon;
grant execute on function public.update_host_payment_status_atomic(text, text, text) to authenticated, service_role;

-- 6g. Commission & Finance RPCs -> strictly require `commissions_finance`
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
set search_path = public, pg_temp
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
    select * into v_actor
    from public.profiles
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
    limit 1;
  end if;
  v_actor_name := coalesce(nullif(v_actor.full_name, ''), nullif(v_actor.email, ''), 'Адміністратор');

  insert into public.commission_payments (
    id, commission_entry_id, booking_id, host_id, host_auth_uid,
    amount, currency, payment_date, reference, note, recorded_by, recorded_by_uid
  )
  values (
    'CP-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6),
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
    'au-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6),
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

create or replace function public.adjust_commission_entry_atomic(
  p_commission_entry_id text,
  p_new_amount numeric,
  p_reason text
)
returns public.commission_entries
language plpgsql
security definer
set search_path = public, pg_temp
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
    select * into v_actor
    from public.profiles
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
    limit 1;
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
    'au-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6),
    coalesce(v_actor.id, 'admin'), v_uid, v_actor_name,
    'Скориговано комісію з ' || v_entry.commission_amount::text || ' на ' || v_new_amount::text || ' (' || trim(p_reason) || ')',
    'commission_entry', v_entry.id, 'success'
  );

  return v_updated;
end;
$$;

revoke all on function public.adjust_commission_entry_atomic(text, numeric, text) from public, anon;
grant execute on function public.adjust_commission_entry_atomic(text, numeric, text) to authenticated, service_role;

create or replace function public.set_host_commission_override_atomic(
  p_host_id text,
  p_pct numeric,
  p_reason text default ''
)
returns public.profiles
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_actor public.profiles%rowtype;
  v_host public.profiles%rowtype;
  v_updated public.profiles%rowtype;
  v_actor_name text;
  v_target_is_primary boolean := false;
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

  v_target_is_primary := coalesce(v_host.is_primary_admin, false)
    or lower(trim(coalesce(v_host.email, ''))) = 'klapchyk@gmail.com'
    or exists (
      select 1 from auth.users u
      where (u.id = v_host.auth_user_id or u.id::text = v_host.id)
        and lower(trim(coalesce(u.email, ''))) = 'klapchyk@gmail.com'
    );

  if coalesce(auth.role(), '') <> 'service_role' and not public.is_primary_admin() then
    if v_target_is_primary then
      raise exception 'Cannot modify primary administrator profile' using errcode = '42501';
    end if;
    if v_host.role = 'admin' and v_host.auth_user_id is distinct from v_uid and v_host.id is distinct from v_uid::text then
      raise exception 'Only primary administrator can modify other administrators' using errcode = '42501';
    end if;
  end if;

  if v_uid is not null then
    select * into v_actor
    from public.profiles
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
    limit 1;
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
    'crh-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6),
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

create or replace function public.set_host_booking_restriction_atomic(
  p_host_id text,
  p_restricted boolean,
  p_reason text default ''
)
returns public.profiles
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_actor public.profiles%rowtype;
  v_target public.profiles%rowtype;
  v_updated public.profiles%rowtype;
  v_actor_name text;
  v_target_is_primary boolean := false;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('users_listings')
     and not public.admin_has_permission('commissions_finance') then
    raise exception 'Недостатньо прав для обмеження нових бронювань власника'
      using errcode = '42501';
  end if;

  select * into v_target from public.profiles where id = p_host_id for update;
  if not found then
    raise exception 'Власника не знайдено' using errcode = 'P0002';
  end if;

  v_target_is_primary := coalesce(v_target.is_primary_admin, false)
    or lower(trim(coalesce(v_target.email, ''))) = 'klapchyk@gmail.com'
    or exists (
      select 1 from auth.users u
      where (u.id = v_target.auth_user_id or u.id::text = v_target.id)
        and lower(trim(coalesce(u.email, ''))) = 'klapchyk@gmail.com'
    );

  if v_target_is_primary then
    raise exception 'Primary administrator account cannot be restricted' using errcode = '42501';
  end if;

  if coalesce(auth.role(), '') <> 'service_role'
     and not public.is_primary_admin()
     and v_target.role = 'admin' then
    raise exception 'Only primary administrator can modify other administrators' using errcode = '42501';
  end if;

  if v_uid is not null then
    select * into v_actor
    from public.profiles
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
    limit 1;
  end if;
  v_actor_name := coalesce(nullif(v_actor.full_name, ''), nullif(v_actor.email, ''), 'Адміністратор');

  update public.profiles
  set new_bookings_restricted = coalesce(p_restricted, false),
      restriction_reason = case when coalesce(p_restricted, false) then trim(coalesce(p_reason, 'Прострочена заборгованість за комісією')) else '' end,
      restricted_at = case when coalesce(p_restricted, false) then now() else null end,
      updated_at = now()
  where id = p_host_id
  returning * into v_updated;

  insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
  values (
    'au-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6),
    coalesce(v_actor.id, 'admin'), v_uid, v_actor_name,
    case when p_restricted then 'Обмежено прийом нових бронювань власника' else 'Знято обмеження на нові бронювання власника' end,
    'profile', p_host_id, 'success'
  );

  return v_updated;
end;
$$;

revoke all on function public.set_host_booking_restriction_atomic(text, boolean, text) from public, anon;
grant execute on function public.set_host_booking_restriction_atomic(text, boolean, text) to authenticated, service_role;

-- 6h. Commission Payment Batches (submit / approve / reject)
--     Non-owner admin submission & all approvals/rejections require `commissions_finance`
create or replace function public.submit_commission_payment_batch_atomic(
  p_batch_id text,
  p_entry_ids text[],
  p_total_amount numeric,
  p_payment_method text,
  p_payment_date date,
  p_reference text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_is_finance_admin boolean := (
    coalesce(auth.role(), '') = 'service_role'
    or public.admin_has_permission('commissions_finance')
  );
  v_clean_batch_id text := trim(coalesce(p_batch_id, ''));
  v_clean_ref text := trim(coalesce(p_reference, ''));
  v_clean_note text := trim(coalesce(p_note, ''));
  v_requested_ids text[];
  v_requested_count integer := 0;
  v_found_count integer := 0;
  v_target_total numeric(12, 2);
  v_remaining_to_allocate numeric(12, 2);
  v_entry record;
  v_listing_owns boolean := false;
  v_pending_batch_sum numeric(12, 2) := 0;
  v_pending_legacy_sum numeric(12, 2) := 0;
  v_open_balance numeric(12, 2) := 0;
  v_alloc numeric(12, 2) := 0;
  v_host_id text := null;
  v_host_uid uuid := null;
  v_host_name text := '';
  v_currency text := null;
  v_req_snapshot jsonb := '{}'::jsonb;
  v_items_json jsonb := '[]'::jsonb;
  v_allocated_total numeric(12, 2) := 0;
  v_has_legacy_claims boolean := (to_regclass('public.commission_settlement_claims') is not null);
  v_has_dup_payment boolean := false;
begin
  if v_uid is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if length(v_clean_batch_id) < 3 then
    raise exception 'Invalid batch identifier' using errcode = '22023';
  end if;
  if p_total_amount is null or round(p_total_amount, 2) <= 0 then
    raise exception 'Payment amount must be greater than zero' using errcode = '22023';
  end if;
  if length(v_clean_ref) < 3 then
    raise exception 'Payment reference must be at least 3 characters' using errcode = '22023';
  end if;
  if p_payment_method not in ('bank_transfer', 'card_transfer', 'hosted_link') then
    raise exception 'Unsupported commission payment method' using errcode = '22023';
  end if;
  if p_entry_ids is null or array_length(p_entry_ids, 1) is null then
    raise exception 'At least one open commission accrual must be selected' using errcode = '22023';
  end if;

  if exists (select 1 from unnest(p_entry_ids) as x where x is null or btrim(x) = '') then
    raise exception 'Commission entry IDs must not contain empty values' using errcode = '22023';
  end if;

  select array_agg(distinct btrim(x))
  into v_requested_ids
  from unnest(p_entry_ids) as x;

  v_requested_count := coalesce(array_length(v_requested_ids, 1), 0);
  if v_requested_count = 0 then
    raise exception 'At least one open commission accrual must be selected' using errcode = '22023';
  end if;

  select coalesce(operator_requisites, '{}'::jsonb)
  into v_req_snapshot
  from public.platform_settings
  where id = 'platform'
  limit 1;
  if not found or v_req_snapshot is null then
    v_req_snapshot := '{}'::jsonb;
  end if;

  v_target_total := round(p_total_amount, 2);
  v_remaining_to_allocate := v_target_total;

  for v_entry in
    select
      ce.*,
      l.host_id as listing_host_id,
      l.host_auth_uid as listing_host_auth_uid
    from public.commission_entries ce
    join public.listings l on l.id = ce.listing_id
    where ce.id = any(v_requested_ids)
    order by ce.due_at asc, ce.created_at asc, ce.id asc
    for update of ce
  loop
    v_found_count := v_found_count + 1;

    if coalesce(v_entry.is_test, false) then
      raise exception 'Test commission entry % cannot be included in a live payment batch', v_entry.id
        using errcode = '22023';
    end if;

    if not v_is_finance_admin then
      v_listing_owns := (
        v_entry.listing_host_auth_uid = v_uid
        or exists (
          select 1
          from public.profiles p
          where p.id = v_entry.listing_host_id
            and (p.auth_user_id = v_uid or p.id = v_uid::text)
            and p.status = 'active'
        )
      );
      if not v_listing_owns then
        raise exception 'Access denied to commission entry %', v_entry.id using errcode = '42501';
      end if;
    end if;

    if v_entry.host_id <> v_entry.listing_host_id then
      raise exception 'Commission entry % host mismatch with listing owner', v_entry.id
        using errcode = '23514';
    end if;

    if v_entry.status in ('paid', 'waived', 'disputed') then
      raise exception 'Commission entry % is closed or disputed (status=%)', v_entry.id, v_entry.status
        using errcode = '22023';
    end if;

    if v_host_id is null then
      v_host_id := v_entry.host_id;
      v_host_uid := coalesce(v_entry.listing_host_auth_uid, v_entry.host_auth_uid);
      v_currency := coalesce(v_entry.currency, 'UAH');
    else
      if v_host_id <> v_entry.host_id then
        raise exception 'All entries in a combined payment must belong to the same host'
          using errcode = '22023';
      end if;
      if v_currency <> coalesce(v_entry.currency, 'UAH') then
        raise exception 'All entries in a combined payment must use the same currency'
          using errcode = '22023';
      end if;
    end if;

    select coalesce(sum(bi.allocated_amount), 0)
    into v_pending_batch_sum
    from public.commission_payment_batch_items bi
    join public.commission_payment_batches b on b.id = bi.batch_id
    where bi.commission_entry_id = v_entry.id
      and b.status = 'pending_review';

    v_pending_legacy_sum := 0;
    if v_has_legacy_claims then
      execute $q$
        select coalesce(sum(amount), 0)
        from public.commission_settlement_claims
        where commission_entry_id = $1
          and status = 'pending_review'
      $q$
      into v_pending_legacy_sum
      using v_entry.id;
      v_pending_legacy_sum := coalesce(v_pending_legacy_sum, 0);
    end if;

    v_open_balance := greatest(
      0,
      round(
        coalesce(v_entry.commission_amount, 0)
        - coalesce(v_entry.paid_amount, 0)
        - v_pending_batch_sum
        - v_pending_legacy_sum,
        2
      )
    );

    if v_open_balance <= 0 or v_remaining_to_allocate <= 0 then
      continue;
    end if;

    v_alloc := least(v_open_balance, v_remaining_to_allocate);
    if v_alloc > 0 then
      v_allocated_total := round(v_allocated_total + v_alloc, 2);
      v_remaining_to_allocate := round(v_remaining_to_allocate - v_alloc, 2);
      v_items_json := v_items_json || jsonb_build_array(
        jsonb_build_object(
          'commission_entry_id', v_entry.id,
          'booking_id', v_entry.booking_id,
          'allocated_amount', v_alloc
        )
      );
    end if;
  end loop;

  if v_found_count <> v_requested_count then
    raise exception 'One or more requested commission entries were not found'
      using errcode = 'P0002';
  end if;

  if v_host_id is null or v_allocated_total <= 0 then
    raise exception 'No open commission balance available for combined payment'
      using errcode = '22023';
  end if;

  if v_remaining_to_allocate <> 0 or v_allocated_total <> v_target_total then
    raise exception 'Payment amount (%) exceeds available open balance (%)', v_target_total, v_allocated_total
      using errcode = '22023';
  end if;

  select exists (
    select 1
    from public.commission_payments cp
    where cp.host_id = v_host_id
      and lower(trim(cp.reference)) = lower(v_clean_ref)
  ) into v_has_dup_payment;

  if v_has_dup_payment then
    raise exception 'Transfer reference "%" has already been recorded for this host', v_clean_ref
      using errcode = '23505';
  end if;

  select coalesce(nullif(trim(full_name), ''), nullif(trim(email), ''), '')
  into v_host_name
  from public.profiles
  where id = v_host_id
  limit 1;
  if not found or v_host_name is null then
    v_host_name := '';
  end if;

  insert into public.commission_payment_batches (
    id, host_id, host_auth_uid, host_name, total_amount, currency,
    payment_method, payment_date, reference, note, requisites_snapshot, status
  )
  values (
    v_clean_batch_id, v_host_id, v_host_uid, v_host_name, v_target_total, v_currency,
    p_payment_method, coalesce(p_payment_date, current_date), v_clean_ref, v_clean_note,
    coalesce(v_req_snapshot, '{}'::jsonb), 'pending_review'
  );

  insert into public.commission_payment_batch_items (
    batch_id, commission_entry_id, booking_id, allocated_amount
  )
  select
    v_clean_batch_id,
    item->>'commission_entry_id',
    item->>'booking_id',
    round((item->>'allocated_amount')::numeric, 2)
  from jsonb_array_elements(v_items_json) as item;

  return jsonb_build_object(
    'ok', true,
    'batch_id', v_clean_batch_id,
    'total_amount', v_target_total,
    'currency', v_currency,
    'items', v_items_json
  );
end;
$$;

revoke all on function public.submit_commission_payment_batch_atomic(text, text[], numeric, text, date, text, text) from public, anon;
grant execute on function public.submit_commission_payment_batch_atomic(text, text[], numeric, text, date, text, text) to authenticated, service_role;

create or replace function public.approve_commission_payment_batch_atomic(
  p_batch_id text,
  p_admin_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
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
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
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

    v_payment_id := 'CP-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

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
    'au-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6),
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
set search_path = public, pg_temp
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
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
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
    'au-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6),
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

-- 6i. resolve_booking_dispute_atomic -> requires `users_listings` or `commissions_finance`;
--     any financial mutation (adjusted total, accruing commission, or waiving existing ledger entry)
--     strictly requires `service_role` or `commissions_finance`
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
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_is_service boolean := (coalesce(auth.role(), '') = 'service_role');
  v_can_finance boolean := (v_is_service or public.admin_has_permission('commissions_finance'));
  v_actor_name text := 'Адміністратор';
  v_booking public.bookings%rowtype;
  v_updated public.bookings%rowtype;
  v_commission public.commission_entries%rowtype;
  v_has_commission boolean := false;
  v_existing_unpaid_comm integer := 0;
begin
  if not v_is_service
     and not public.admin_has_permission('users_listings')
     and not v_can_finance then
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

  if (p_adjusted_total is not null or coalesce(p_accrue_commission, false) = true)
     and not v_can_finance then
    raise exception 'Недостатньо прав: коригування суми або нарахування комісії потребує доступу до «Комісії та фінансові налаштування».'
      using errcode = '42501';
  end if;

  if v_uid is not null then
    select coalesce(nullif(trim(full_name), ''), nullif(trim(email), ''), 'Адміністратор')
    into v_actor_name
    from public.profiles
    where auth_user_id = v_uid or id = v_uid::text
    order by case when auth_user_id = v_uid then 0 else 1 end
    limit 1;
    v_actor_name := coalesce(nullif(trim(v_actor_name), ''), 'Адміністратор');
  elsif v_is_service then
    v_actor_name := 'service_role';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання не знайдено.' using errcode = 'P0002';
  end if;

  if (p_final_status in ('cancelled', 'no_show') or not coalesce(p_accrue_commission, false))
     and not v_can_finance then
    select count(*) into v_existing_unpaid_comm
    from public.commission_entries
    where booking_id = p_booking_id and paid_amount = 0 and status <> 'waived';
    if v_existing_unpaid_comm > 0 then
      raise exception 'Недостатньо прав: списання нарахованої комісії потребує доступу до «Комісії та фінансові налаштування».'
        using errcode = '42501';
    end if;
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
    if v_can_finance then
      update public.commission_entries
      set status = 'waived',
          adjustment_reason = trim(p_resolution),
          adjusted_by = v_actor_name,
          updated_at = now()
      where booking_id = p_booking_id and paid_amount = 0;
    end if;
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

-- 6j. iCal RPCs (rotate_listing_ical_token & sync_listing_ical_feed_blocks_atomic)
--     Non-owner admin access requires `users_listings`; uses native `gen_random_uuid()`
create or replace function public.rotate_listing_ical_token(p_listing_id text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_token text;
begin
  if v_uid is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.listings l
    where l.id = p_listing_id
      and l.deleted_at is null
      and l.status <> 'deleted'
  ) then
    raise exception 'Listing % not found', p_listing_id using errcode = 'P0002';
  end if;

  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('users_listings')
     and not public.is_listing_owner(p_listing_id) then
    raise exception 'Not authorized to manage iCal export token for listing %', p_listing_id
      using errcode = '42501';
  end if;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  insert into public.listing_ical_tokens (listing_id, export_token, rotated_at)
  values (p_listing_id, v_token, now())
  on conflict (listing_id) do update
    set export_token = excluded.export_token,
        rotated_at = now();

  return v_token;
end;
$$;

revoke all on function public.rotate_listing_ical_token(text) from public, anon;
grant execute on function public.rotate_listing_ical_token(text) to authenticated, service_role;

create or replace function public.sync_listing_ical_feed_blocks_atomic(
  p_feed_id text,
  p_blocks jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_feed public.listing_ical_feeds%rowtype;
  v_listing record;
  v_blk jsonb;
  v_blk_id text;
  v_ext_uid text;
  v_summary text;
  v_start date;
  v_end date;
  v_conflict record;
  v_imported integer := 0;
  v_conflicts integer := 0;
  v_conflict_list jsonb := '[]'::jsonb;
begin
  if v_uid is null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_feed
  from public.listing_ical_feeds
  where id = p_feed_id;

  if not found then
    raise exception 'iCal feed % not found', p_feed_id using errcode = 'P0002';
  end if;

  if coalesce(auth.role(), '') <> 'service_role'
     and not public.admin_has_permission('users_listings')
     and not public.is_listing_owner(v_feed.listing_id) then
    raise exception 'Not authorized to synchronize iCal feed %', p_feed_id using errcode = '42501';
  end if;

  select id, title, host_id, host_auth_uid
  into v_listing
  from public.listings
  where id = v_feed.listing_id
  for update;

  if not found then
    raise exception 'Listing % not found', v_feed.listing_id using errcode = 'P0002';
  end if;

  delete from public.listing_calendar_blocks
  where feed_id = v_feed.id
    and listing_id = v_feed.listing_id;

  update public.listing_ical_sync_conflicts
  set status = 'resolved',
      resolved_at = now(),
      resolved_by = 'ical_sync'
  where feed_id = v_feed.id
    and status = 'open';

  if p_blocks is not null and jsonb_typeof(p_blocks) = 'array' then
    for v_blk in select * from jsonb_array_elements(p_blocks)
    loop
      v_start := (v_blk->>'start_date')::date;
      v_end := (v_blk->>'end_date')::date;
      if v_start is null or v_end is null or v_end <= v_start then
        continue;
      end if;

      v_blk_id := coalesce(
        nullif(trim(v_blk->>'id'), ''),
        'icb-' || substr(md5(v_feed.id || ':' || v_start::text || ':' || v_end::text || ':' || coalesce(v_blk->>'external_uid', '')), 1, 14)
      );
      v_ext_uid := left(trim(coalesce(v_blk->>'external_uid', '')), 255);
      v_summary := left(coalesce(nullif(trim(v_blk->>'summary'), ''), 'External reservation'), 160);

      select b.id, b.check_in, b.check_out
      into v_conflict
      from public.bookings b
      where b.listing_id = v_feed.listing_id
        and coalesce(b.is_test, false) = false
        and coalesce(b.is_demo, false) = false
        and b.status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation')
        and v_start < b.check_out
        and v_end > b.check_in
      limit 1;

      if v_conflict.id is not null then
        insert into public.listing_ical_sync_conflicts (
          id, listing_id, feed_id, source_platform, external_uid,
          start_date, end_date, conflicting_booking_id, status, note
        )
        values (
          'icc-' || substr(md5(v_feed.id || ':' || v_conflict.id || ':' || v_start::text || ':' || v_end::text), 1, 14),
          v_feed.listing_id, v_feed.id, v_feed.source_platform, v_ext_uid,
          v_start, v_end, v_conflict.id, 'open',
          format(
            'Зовнішній календар (%s) має зайняті дати %s — %s, що перетинаються з підтвердженим бронюванням %s (%s — %s)',
            v_feed.source_platform, v_start, v_end, v_conflict.id, v_conflict.check_in, v_conflict.check_out
          )
        )
        on conflict (id) do update
          set status = 'open',
              detected_at = now(),
              resolved_at = null,
              resolved_by = null,
              note = excluded.note;

        insert into public.notifications (
          id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
        )
        values (
          'ntf_' || replace(gen_random_uuid()::text, '-', ''),
          v_listing.host_id, v_listing.host_auth_uid, 'host', 'ical_sync_conflict',
          format('Конфлікт календаря iCal (%s)', v_conflict.id),
          format(
            'Під час синхронізації %s для «%s» виявлено перетин дат %s — %s із підтвердженим бронюванням %s. Перевірте календар.',
            v_feed.source_platform, coalesce(v_listing.title, v_listing.id), v_start, v_end, v_conflict.id
          ),
          'in_app', 'not_applicable', v_conflict.id, false, '/host/calendar',
          'ical_conflict:' || v_feed.id || ':' || v_conflict.id || ':' || v_start::text || ':' || v_end::text,
          now()
        )
        on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;

        v_conflicts := v_conflicts + 1;
        v_conflict_list := v_conflict_list || jsonb_build_array(
          jsonb_build_object(
            'booking_id', v_conflict.id,
            'start_date', v_start,
            'end_date', v_end,
            'source_platform', v_feed.source_platform
          )
        );
      else
        insert into public.listing_calendar_blocks (
          id, listing_id, source_type, feed_id, source_platform,
          external_uid, summary, start_date, end_date, updated_at
        )
        values (
          v_blk_id, v_feed.listing_id, 'ical_import', v_feed.id, v_feed.source_platform,
          v_ext_uid, v_summary, v_start, v_end, now()
        )
        on conflict do nothing;

        v_imported := v_imported + 1;
      end if;
    end loop;
  end if;

  update public.listing_ical_feeds
  set
    last_synced_at = now(),
    last_sync_status = case when v_conflicts > 0 then 'conflict' else 'ok' end,
    last_sync_error = case
      when v_conflicts > 0 then format('Виявлено %s конфлікт(ів) із підтвердженими бронюваннями ROVVELA', v_conflicts)
      else ''
    end,
    events_count = v_imported,
    conflicts_count = v_conflicts,
    updated_at = now()
  where id = v_feed.id;

  return jsonb_build_object(
    'ok', true,
    'feed_id', v_feed.id,
    'listing_id', v_feed.listing_id,
    'imported_count', v_imported,
    'conflicts_count', v_conflicts,
    'conflicts', v_conflict_list
  );
end;
$$;

revoke all on function public.sync_listing_ical_feed_blocks_atomic(text, jsonb) from public, anon;
grant execute on function public.sync_listing_ical_feed_blocks_atomic(text, jsonb) to authenticated, service_role;

notify pgrst, 'reload schema';
