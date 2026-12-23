-- ============================================================================
-- Migration 0018: Primary Administrator Hierarchy & Admin Role Management
-- ============================================================================
-- Safe, additive, idempotent migration for ROVVELA production database.
-- 1. Adds `is_primary_admin` flag on `public.profiles` and marks project owner
--    (`klapchyk@gmail.com`) without touching existing listings, bookings, or UUIDs.
-- 2. Adds `public.is_primary_admin()` helper function for RLS and triggers.
-- 3. Hardens `public.prevent_profile_privilege_escalation()` so:
--    - No non-service client can alter `is_primary_admin`.
--    - No user (not even another admin) can demote, block, or alter the Primary Admin.
--    - Only the Primary Admin can grant/revoke `'admin'` role or modify another admin.
--    - Appointed admins keep full standard admin rights over travelers and hosts.
-- 4. Adds `BEFORE DELETE` trigger blocking deletion of Primary Admin and blocking
--    appointed admins from deleting other admins.
-- 5. Provides `public.admin_manage_admin_role(...)` RPC for atomic Primary Admin
--    role assignment/revocation with audit logging.
-- ============================================================================

alter table public.profiles
  add column if not exists is_primary_admin boolean not null default false;

-- Backfill Primary Administrator flag exclusively for project owner without modifying existing UUIDs/data
update public.profiles
set
  role = 'admin',
  can_host = true,
  status = 'active',
  is_primary_admin = true,
  updated_at = now()
where lower(email) = 'klapchyk@gmail.com';

create index if not exists idx_profiles_is_primary_admin
  on public.profiles (is_primary_admin)
  where is_primary_admin = true;

-- Helper: true only when the authenticated caller is an active Primary Administrator
create or replace function public.is_primary_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where (p.auth_user_id = auth.uid() or p.id = auth.uid()::text)
      and p.role = 'admin'
      and p.status = 'active'
      and (p.is_primary_admin = true or lower(coalesce(p.email, '')) = 'klapchyk@gmail.com')
  );
$$;

-- Harden profile privilege escalation trigger with Primary Admin vs Appointed Admin boundaries
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
  caller_uid uuid := auth.uid();
  old_is_primary boolean := coalesce(old.is_primary_admin, false)
    or (old.role = 'admin' and lower(coalesce(old.email, '')) = 'klapchyk@gmail.com');
  new_is_primary boolean := coalesce(new.is_primary_admin, false);
begin
  -- Trusted backend / SQL editor / service_role bypass
  if jwt_role = 'service_role' or caller_uid is null then
    return new;
  end if;

  -- Nobody from client context may ever toggle is_primary_admin
  if new_is_primary is distinct from coalesce(old.is_primary_admin, false) then
    raise exception 'Changing is_primary_admin is forbidden';
  end if;

  -- Primary Admin account is strictly protected against demotion, blocking, or restriction
  if old_is_primary then
    if new.role is distinct from 'admin' or new.status is distinct from 'active' then
      raise exception 'Primary administrator account cannot be demoted or blocked';
    end if;
    if coalesce(new.new_bookings_restricted, false) is distinct from coalesce(old.new_bookings_restricted, false)
       and not (old.auth_user_id = caller_uid or old.id = caller_uid::text) then
      raise exception 'Only primary administrator can manage own account settings';
    end if;
    -- Other admins cannot alter the Primary Admin profile at all
    if not (old.auth_user_id = caller_uid or old.id = caller_uid::text) then
      raise exception 'Cannot modify primary administrator profile';
    end if;
    return new;
  end if;

  -- Primary Admin can appoint/demote/manage other admins and all regular users
  if public.is_primary_admin() then
    return new;
  end if;

  -- Appointed (non-primary) Admins: full standard access to travelers & hosts,
  -- but strictly forbidden from appointing admins, revoking admins, or modifying other admins
  if public.is_admin() then
    if new.role = 'admin' and old.role is distinct from 'admin' then
      raise exception 'Only primary administrator can appoint administrators';
    end if;
    if old.role = 'admin' and not (old.auth_user_id = caller_uid or old.id = caller_uid::text) then
      raise exception 'Only primary administrator can modify other administrators';
    end if;
    if old.role = 'admin' and new.role is distinct from old.role then
      raise exception 'Only primary administrator can revoke administrator role';
    end if;
    return new;
  end if;

  -- Regular non-admin users: preserve existing self-upgrade rules (traveler <-> host only)
  if new.role = 'admin' and old.role is distinct from 'admin' then
    raise exception 'Cannot self-assign admin role';
  end if;

  if new.role is distinct from old.role then
    if not (old.role = 'traveler' and new.role = 'host') then
      raise exception 'Direct role change is not allowed';
    end if;
  end if;

  if new.status is distinct from old.status then
    raise exception 'Cannot modify own account status';
  end if;

  if new.is_tester is distinct from old.is_tester then
    raise exception 'Cannot modify own tester status';
  end if;

  if new.commission_override_pct is distinct from old.commission_override_pct then
    raise exception 'Cannot modify own commission override';
  end if;

  if new.new_bookings_restricted is distinct from old.new_bookings_restricted then
    raise exception 'Cannot modify own booking restriction';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_privilege_escalation on public.profiles;
create trigger trg_prevent_profile_privilege_escalation
  before update on public.profiles
  for each row
  execute function public.prevent_profile_privilege_escalation();

-- Protect Primary Admin and Appointed Admins on DELETE
create or replace function public.protect_admin_profile_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
  caller_uid uuid := auth.uid();
  target_is_primary boolean := coalesce(old.is_primary_admin, false)
    or (old.role = 'admin' and lower(coalesce(old.email, '')) = 'klapchyk@gmail.com');
begin
  if jwt_role = 'service_role' or caller_uid is null then
    return old;
  end if;

  if target_is_primary then
    raise exception 'Primary administrator account cannot be deleted';
  end if;

  if old.auth_user_id = caller_uid or old.id = caller_uid::text then
    raise exception 'Cannot delete currently active account';
  end if;

  if old.role = 'admin' and not public.is_primary_admin() then
    raise exception 'Only primary administrator can delete other administrators';
  end if;

  if not public.is_admin() then
    raise exception 'Only administrators can delete user profiles';
  end if;

  return old;
end;
$$;

drop trigger if exists trg_protect_admin_profile_delete on public.profiles;
create trigger trg_protect_admin_profile_delete
  before delete on public.profiles
  for each row
  execute function public.protect_admin_profile_delete();

-- Atomic RPC for Primary Administrator to grant or revoke administrator role with audit log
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
begin
  if v_caller_uid is null or not public.is_primary_admin() then
    raise exception 'Only primary administrator can manage administrator roles';
  end if;

  select * into v_target
  from public.profiles
  where id = p_target_profile_id or auth_user_id::text = p_target_profile_id
  limit 1;

  if not found then
    raise exception 'Target user profile not found';
  end if;

  if coalesce(v_target.is_primary_admin, false)
     or (v_target.role = 'admin' and lower(coalesce(v_target.email, '')) = 'klapchyk@gmail.com')
     or v_target.auth_user_id = v_caller_uid
     or v_target.id = v_caller_uid::text then
    raise exception 'Cannot change role of primary administrator or own account';
  end if;

  if p_make_admin then
    if v_target.status = 'blocked' then
      raise exception 'Unblock user before appointing as administrator';
    end if;
    v_next_role := 'admin';
    v_next_can_host := true;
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
  end if;

  update public.profiles
  set
    role = v_next_role,
    can_host = v_next_can_host,
    updated_at = now()
  where id = v_target.id;

  select email into v_caller_email
  from public.profiles
  where auth_user_id = v_caller_uid or id = v_caller_uid::text
  limit 1;

  insert into public.admin_logs (
    id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result
  ) values (
    'au-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10),
    v_caller_uid::text,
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
    'canHost', v_next_can_host
  );
end;
$$;

grant execute on function public.is_primary_admin() to authenticated;
grant execute on function public.admin_manage_admin_role(text, boolean, text) to authenticated;
