-- =============================================================================
-- ROVVELA Migration 0017 (Hardened Security & Integrity Edition)
-- 1) Combined (Batch) Commission Payments — RPC-only writes, strict ownership &
--    exact allocation sum verification, immutable approved payment history,
--    real Migration 0012 column/status alignment (recorded_by / partially_paid)
-- 2) Least-privilege RLS & GRANTs — owner verified via real listings/profiles,
--    explicit REVOKE from PUBLIC & anon on all SECURITY DEFINER functions
-- 3) Bidirectional iCal Double-Booking Protection — shared listing row lock,
--    listing_id update coverage, composite FK preventing cross-listing feed
--    attachment, explicit conflict tracking table & atomic sync RPC
-- 4) Public Calendar Privacy — raw listing_calendar_blocks & summary restricted
--    to owner/admin only; safe non-PII public availability view/function
-- 5) Unconditional Listing Owner Immutability — blocks host_id & host_auth_uid
--    changes on UPDATE even when OLD is NULL/empty; removes duplicate RLS policy
--
-- Safe, additive, idempotent migration. Preserves all existing bookings,
-- listings, commission_entries, commission_payments, and financial history.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 0. Shared Ownership Verification Helper (NEVER trusts client-supplied host_id)
-- -----------------------------------------------------------------------------
create or replace function public.is_listing_owner(p_listing_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.listings l
    where l.id = p_listing_id
      and auth.uid() is not null
      and (
        l.host_auth_uid = auth.uid()
        or exists (
          select 1
          from public.profiles p
          where p.id = l.host_id
            and p.auth_user_id = auth.uid()
            and p.status = 'active'
        )
      )
  );
$$;

revoke all on function public.is_listing_owner(text) from public, anon;
grant execute on function public.is_listing_owner(text) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 1. Combined (Batch) Commission Payments & Immutable Requisites Snapshot
-- -----------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.commission_settlement_claims') is not null then
    alter table public.commission_settlement_claims
      add column if not exists is_batch boolean not null default false,
      add column if not exists covered_entries jsonb not null default '[]'::jsonb,
      add column if not exists requisites_snapshot jsonb not null default '{}'::jsonb;
  end if;
end $$;

create table if not exists public.commission_payment_batches (
  id text primary key check (char_length(trim(id)) >= 3),
  host_id text not null references public.profiles(id) on delete restrict,
  host_auth_uid uuid references auth.users(id) on delete set null,
  host_name text not null default '',
  total_amount numeric(12, 2) not null check (total_amount > 0),
  currency text not null default 'UAH' check (currency in ('UAH', 'EUR', 'USD')),
  payment_method text not null
    check (payment_method in ('bank_transfer', 'card_transfer', 'hosted_link')),
  payment_date date not null default current_date,
  reference text not null check (char_length(trim(reference)) >= 3),
  note text not null default '',
  requisites_snapshot jsonb not null default '{}'::jsonb,
  status text not null default 'pending_review'
    check (status in ('pending_review', 'approved', 'rejected')),
  reviewed_by text,
  reviewed_by_auth_uid uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_commission_payment_batches_host
  on public.commission_payment_batches (host_id, created_at desc);

create index if not exists idx_commission_payment_batches_status
  on public.commission_payment_batches (status, created_at desc);

create unique index if not exists uq_commission_payment_batches_host_ref_active
  on public.commission_payment_batches (host_id, lower(trim(reference)))
  where status in ('pending_review', 'approved');

drop trigger if exists trg_commission_payment_batches_updated_at on public.commission_payment_batches;
create trigger trg_commission_payment_batches_updated_at
  before update on public.commission_payment_batches
  for each row execute function public.set_updated_at();

create table if not exists public.commission_payment_batch_items (
  id bigserial primary key,
  batch_id text not null references public.commission_payment_batches(id) on delete restrict,
  commission_entry_id text not null references public.commission_entries(id) on delete restrict,
  booking_id text not null references public.bookings(id) on delete restrict,
  allocated_amount numeric(12, 2) not null check (allocated_amount > 0),
  payment_id text references public.commission_payments(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (batch_id, commission_entry_id)
);

create index if not exists idx_commission_batch_items_entry
  on public.commission_payment_batch_items (commission_entry_id);

-- Strict RLS: authenticated users can ONLY READ their own batches/items;
-- ALL writes MUST go through the audited SECURITY DEFINER RPCs below.
alter table public.commission_payment_batches enable row level security;
alter table public.commission_payment_batch_items enable row level security;

revoke all on table public.commission_payment_batches from public, anon, authenticated;
revoke all on table public.commission_payment_batch_items from public, anon, authenticated;
grant select on table public.commission_payment_batches to authenticated;
grant select on table public.commission_payment_batch_items to authenticated;
grant all on table public.commission_payment_batches to service_role;
grant all on table public.commission_payment_batch_items to service_role;

-- Drop any legacy direct-write policies
drop policy if exists "commission_batches_insert_owner_or_admin" on public.commission_payment_batches;
drop policy if exists "commission_batches_update_admin_only" on public.commission_payment_batches;
drop policy if exists "commission_batch_items_insert_owner_or_admin" on public.commission_payment_batch_items;

drop policy if exists "commission_batches_select_owner_or_admin" on public.commission_payment_batches;
create policy "commission_batches_select_owner_or_admin"
  on public.commission_payment_batches
  for select
  to authenticated
  using (
    public.is_admin()
    or host_auth_uid = auth.uid()
    or host_id = public.current_profile_id()
  );

drop policy if exists "commission_batch_items_select_owner_or_admin" on public.commission_payment_batch_items;
create policy "commission_batch_items_select_owner_or_admin"
  on public.commission_payment_batch_items
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.commission_payment_batches b
      where b.id = commission_payment_batch_items.batch_id
        and (b.host_auth_uid = auth.uid() or b.host_id = public.current_profile_id())
    )
  );

-- Protect approved batch payment history & confirmed commission receipts from deletion/tampering
create or replace function public.trg_commission_batches_protect_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if old.status = 'approved' then
      raise exception 'COMMISSION_HISTORY_IMMUTABLE: Видалення підтвердженого зведеного платежу (%) заборонено', old.id
        using errcode = '42501';
    end if;
    if auth.role() <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
      raise exception 'COMMISSION_HISTORY_IMMUTABLE: Пряме видалення заявок на оплату комісії заборонено'
        using errcode = '42501';
    end if;
    return old;
  end if;

  -- UPDATE guard: approved batches are completely immutable; financial fields never change
  if old.status = 'approved' then
    raise exception 'COMMISSION_HISTORY_IMMUTABLE: Підтверджений зведений платіж (%) неможливо змінити', old.id
      using errcode = '42501';
  end if;

  if new.host_id is distinct from old.host_id
     or new.host_auth_uid is distinct from old.host_auth_uid
     or new.total_amount is distinct from old.total_amount
     or new.currency is distinct from old.currency
     or new.payment_method is distinct from old.payment_method
     or new.payment_date is distinct from old.payment_date
     or new.reference is distinct from old.reference
     or new.requisites_snapshot is distinct from old.requisites_snapshot then
    raise exception 'COMMISSION_HISTORY_IMMUTABLE: Фінансові параметри та реквізити заявки (%) захищені від зміни', old.id
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.trg_commission_batches_protect_history() from public, anon, authenticated;

drop trigger if exists commission_batches_protect_history on public.commission_payment_batches;
create trigger commission_batches_protect_history
  before update or delete on public.commission_payment_batches
  for each row
  execute function public.trg_commission_batches_protect_history();

create or replace function public.trg_commission_batch_items_protect_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_batch_status text;
begin
  select status
  into v_batch_status
  from public.commission_payment_batches
  where id = old.batch_id;

  if tg_op = 'DELETE' then
    if coalesce(v_batch_status, '') = 'approved' or old.payment_id is not null then
      raise exception 'COMMISSION_HISTORY_IMMUTABLE: Видалення позицій підтвердженого платежу заборонено'
        using errcode = '42501';
    end if;
    if auth.role() <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
      raise exception 'COMMISSION_HISTORY_IMMUTABLE: Пряме видалення позицій зведеного платежу заборонено'
        using errcode = '42501';
    end if;
    return old;
  end if;

  -- UPDATE guard: only attaching payment_id once during approval of a pending_review batch is permitted
  if coalesce(v_batch_status, '') = 'approved' then
    raise exception 'COMMISSION_HISTORY_IMMUTABLE: Позиції підтвердженого платежу неможливо змінити'
      using errcode = '42501';
  end if;

  if new.batch_id is distinct from old.batch_id
     or new.commission_entry_id is distinct from old.commission_entry_id
     or new.booking_id is distinct from old.booking_id
     or new.allocated_amount is distinct from old.allocated_amount
     or (old.payment_id is not null and new.payment_id is distinct from old.payment_id) then
    raise exception 'COMMISSION_HISTORY_IMMUTABLE: Розподіл сум у зведеному платежі неможливо змінити'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.trg_commission_batch_items_protect_history() from public, anon, authenticated;

drop trigger if exists commission_batch_items_protect_history on public.commission_payment_batch_items;
create trigger commission_batch_items_protect_history
  before update or delete on public.commission_payment_batch_items
  for each row
  execute function public.trg_commission_batch_items_protect_history();

-- Protect confirmed commission_payments receipts from modification or deletion of live financial history
revoke update, delete on table public.commission_payments from public, anon, authenticated;

create or replace function public.trg_commission_payments_protect_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_demo_or_test boolean := false;
begin
  if tg_op = 'UPDATE' then
    raise exception 'COMMISSION_PAYMENT_IMMUTABLE: Підтверджені квитанції оплати комісії (%) неможливо редагувати', old.id
      using errcode = '42501';
  end if;

  -- Allow deleting ONLY demo/test receipts during explicit demo cleanup; live confirmed receipts are strictly immutable
  select coalesce(ce.is_test, false) or coalesce(b.is_demo, false) or coalesce(b.is_test, false)
  into v_is_demo_or_test
  from public.commission_entries ce
  left join public.bookings b on b.id = ce.booking_id
  where ce.id = old.commission_entry_id;

  if not coalesce(v_is_demo_or_test, false) then
    raise exception 'COMMISSION_PAYMENT_IMMUTABLE: Видалення підтвердженого платежу комісії (%) заборонено', old.id
      using errcode = '42501';
  end if;

  return old;
end;
$$;

revoke all on function public.trg_commission_payments_protect_history() from public, anon, authenticated;

drop trigger if exists commission_payments_protect_history on public.commission_payments;
create trigger commission_payments_protect_history
  before update or delete on public.commission_payments
  for each row
  execute function public.trg_commission_payments_protect_history();

-- Atomic host batch submission:
-- - Verifies caller identity & ownership via real listings/profiles (never trusts raw host_id)
-- - Verifies every requested entry exists, belongs to same host & currency, is live & open
-- - Checks pending allocations across batches AND legacy commission_settlement_claims
-- - Blocks duplicate references across batches AND already confirmed commission_payments
-- - Guarantees exact sum equality: SUM(allocated_amount) = round(p_total_amount, 2)
-- - Handles missing platform_settings / profiles rows safely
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
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean := public.is_admin();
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
  if v_uid is null then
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

  -- Deduplicate and reject null/blank entry IDs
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

  -- Safely snapshot platform requisites even if platform_settings row is absent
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

    -- Reject test accruals from real payment batches
    if coalesce(v_entry.is_test, false) then
      raise exception 'Test commission entry % cannot be included in a live payment batch', v_entry.id
        using errcode = '22023';
    end if;

    -- Verify caller owns the underlying listing (via listings/profiles, never trusting client host_id)
    if not v_is_admin then
      v_listing_owns := (
        v_entry.listing_host_auth_uid = v_uid
        or exists (
          select 1
          from public.profiles p
          where p.id = v_entry.listing_host_id
            and p.auth_user_id = v_uid
            and p.status = 'active'
        )
      );
      if not v_listing_owns then
        raise exception 'Access denied to commission entry %', v_entry.id using errcode = '42501';
      end if;
    end if;

    -- Enforce consistency between accrual host_id and listing owner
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

    -- Sum pending amounts locked in other pending_review batches
    select coalesce(sum(bi.allocated_amount), 0)
    into v_pending_batch_sum
    from public.commission_payment_batch_items bi
    join public.commission_payment_batches b on b.id = bi.batch_id
    where bi.commission_entry_id = v_entry.id
      and b.status = 'pending_review';

    -- Also account for pending single/legacy claims if dedicated table exists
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

    if v_open_balance <= 0 then
      continue;
    end if;

    if v_remaining_to_allocate <= 0 then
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

  -- Every requested entry ID must exist and be validated (never silently ignore unknown/foreign IDs)
  if v_found_count <> v_requested_count then
    raise exception 'One or more requested commission entries were not found'
      using errcode = 'P0002';
  end if;

  if v_host_id is null or v_allocated_total <= 0 then
    raise exception 'No open commission balance available for combined payment'
      using errcode = '22023';
  end if;

  -- Exact sum invariant: allocated items MUST equal the requested payment amount exactly
  if v_remaining_to_allocate <> 0 or v_allocated_total <> v_target_total then
    raise exception 'Payment amount (%) exceeds available open balance (%)', v_target_total, v_allocated_total
      using errcode = '22023';
  end if;

  -- Block reusing a transfer reference already confirmed in commission_payments for this host
  select exists (
    select 1
    from public.commission_payments cp
    where cp.host_id = v_host_id
      and lower(trim(cp.reference)) = lower(v_clean_ref)
  )
  into v_has_dup_payment;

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
    id,
    host_id,
    host_auth_uid,
    host_name,
    total_amount,
    currency,
    payment_method,
    payment_date,
    reference,
    note,
    requisites_snapshot,
    status
  )
  values (
    v_clean_batch_id,
    v_host_id,
    v_host_uid,
    v_host_name,
    v_target_total,
    v_currency,
    p_payment_method,
    coalesce(p_payment_date, current_date),
    v_clean_ref,
    v_clean_note,
    coalesce(v_req_snapshot, '{}'::jsonb),
    'pending_review'
  );

  insert into public.commission_payment_batch_items (
    batch_id,
    commission_entry_id,
    booking_id,
    allocated_amount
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

-- Atomic admin approval of combined commission payment batch:
-- - Admin/service_role only
-- - Verifies batch has items, every item matches batch host & currency, and SUM(allocated_amount) = total_amount
-- - Blocks double-approval, already closed entries, over-payment, and duplicate confirmed references
-- - Writes to REAL commission_payments columns (recorded_by, recorded_by_uid)
-- - Updates commission_entries.status using REAL CHECK values ('paid', 'overdue', 'partially_paid')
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
  if auth.role() <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin')
     and not public.is_admin() then
    raise exception 'Only administrators can approve commission payment batches'
      using errcode = '42501';
  end if;

  select *
  into v_batch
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

  -- Pre-verify exact allocation count and sum invariant BEFORE recording any payment
  select count(*), coalesce(round(sum(allocated_amount), 2), 0)
  into v_items_count, v_items_sum
  from public.commission_payment_batch_items
  where batch_id = p_batch_id;

  if v_items_count = 0 then
    raise exception 'Commission payment batch % has no allocated items', p_batch_id
      using errcode = '23514';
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

  -- Lock items & entries in deterministic order to prevent deadlocks
  for v_item in
    select *
    from public.commission_payment_batch_items
    where batch_id = p_batch_id
    order by commission_entry_id asc, id asc
    for update
  loop
    if v_item.payment_id is not null then
      raise exception 'Batch item % already linked to payment %', v_item.id, v_item.payment_id
        using errcode = '23505';
    end if;

    select *
    into v_entry
    from public.commission_entries
    where id = v_item.commission_entry_id
    for update;

    if not found then
      raise exception 'Covered commission entry % not found', v_item.commission_entry_id
        using errcode = 'P0002';
    end if;

    if v_entry.host_id <> v_batch.host_id then
      raise exception 'Commission entry % does not belong to batch host %', v_entry.id, v_batch.host_id
        using errcode = '23514';
    end if;

    if v_entry.booking_id <> v_item.booking_id then
      raise exception 'Batch item booking mismatch for commission entry %', v_entry.id
        using errcode = '23514';
    end if;

    if coalesce(v_entry.currency, 'UAH') <> v_batch.currency then
      raise exception 'Currency mismatch between batch (%) and entry % (%)', v_batch.currency, v_entry.id, v_entry.currency
        using errcode = '23514';
    end if;

    if v_entry.status in ('paid', 'waived', 'disputed') then
      raise exception 'Commission entry % is already closed or disputed and cannot be paid', v_entry.id
        using errcode = '22023';
    end if;

    if exists (
      select 1
      from public.commission_payments cp
      where cp.commission_entry_id = v_entry.id
        and lower(trim(cp.reference)) = lower(trim(v_batch.reference))
    ) then
      raise exception 'Payment reference "%" already recorded for entry %', v_batch.reference, v_entry.id
        using errcode = '23505';
    end if;

    v_remaining := greatest(0, round(coalesce(v_entry.commission_amount, 0) - coalesce(v_entry.paid_amount, 0), 2));
    if v_item.allocated_amount > v_remaining then
      raise exception 'Allocated amount (%) exceeds remaining balance (%) for entry %', v_item.allocated_amount, v_remaining, v_entry.id
        using errcode = '22023';
    end if;

    v_payment_id := 'CP-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 6);

    insert into public.commission_payments (
      id,
      commission_entry_id,
      booking_id,
      host_id,
      host_auth_uid,
      amount,
      currency,
      payment_date,
      reference,
      note,
      recorded_by,
      recorded_by_uid
    )
    values (
      v_payment_id,
      v_entry.id,
      v_entry.booking_id,
      v_entry.host_id,
      v_entry.host_auth_uid,
      round(v_item.allocated_amount, 2),
      coalesce(v_entry.currency, 'UAH'),
      v_batch.payment_date,
      v_batch.reference,
      v_note,
      v_actor_name,
      v_uid
    );

    v_new_paid := round(coalesce(v_entry.paid_amount, 0) + v_item.allocated_amount, 2);
    -- Strictly matches Migration 0012 CHECK constraint:
    -- ('accrued', 'partially_paid', 'paid', 'overdue', 'waived', 'adjusted', 'disputed')
    v_new_status := case
      when v_new_paid >= coalesce(v_entry.commission_amount, 0) then 'paid'
      when now() > v_entry.due_at then 'overdue'
      else 'partially_paid'
    end;

    update public.commission_entries
    set
      paid_amount = v_new_paid,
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
  set
    status = 'approved',
    reviewed_by = v_actor_name,
    reviewed_by_auth_uid = v_uid,
    reviewed_at = now(),
    updated_at = now()
  where id = p_batch_id;

  insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
  values (
    'au-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 6),
    v_actor_id,
    v_uid,
    v_actor_name,
    format('Підтверджено зведений платіж комісії на %s %s (%s записів)', v_batch.total_amount, v_batch.currency, coalesce(array_length(v_payment_ids, 1), 0)),
    'commission_payment_batch',
    p_batch_id,
    'success'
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
  if auth.role() <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin')
     and not public.is_admin() then
    raise exception 'Only administrators can reject commission payment batches'
      using errcode = '42501';
  end if;
  if length(v_clean_reason) < 3 then
    raise exception 'Rejection reason must be at least 3 characters' using errcode = '22023';
  end if;

  select *
  into v_batch
  from public.commission_payment_batches
  where id = p_batch_id
  for update;

  if not found then
    raise exception 'Commission payment batch % not found', p_batch_id using errcode = 'P0002';
  end if;
  if v_batch.status <> 'pending_review' then
    raise exception 'Commission payment batch % has already been processed', p_batch_id
      using errcode = '22023';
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
  set
    status = 'rejected',
    rejection_reason = v_clean_reason,
    reviewed_by = v_actor_name,
    reviewed_by_auth_uid = v_uid,
    reviewed_at = now(),
    updated_at = now()
  where id = p_batch_id;

  insert into public.admin_logs (id, actor_id, actor_auth_uid, actor_name, action, target_type, target_id, result)
  values (
    'au-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 6),
    v_actor_id,
    v_uid,
    v_actor_name,
    format('Відхилено зведений платіж комісії: %s', v_clean_reason),
    'commission_payment_batch',
    p_batch_id,
    'success'
  );

  return jsonb_build_object('ok', true, 'batch_id', p_batch_id, 'status', 'rejected');
end;
$$;

revoke all on function public.reject_commission_payment_batch_atomic(text, text) from public, anon;
grant execute on function public.reject_commission_payment_batch_atomic(text, text) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. iCal Calendar Sync (Tokens, External Feeds, Blocks, Sync Conflicts)
-- -----------------------------------------------------------------------------
create table if not exists public.listing_ical_tokens (
  listing_id text primary key references public.listings(id) on delete cascade,
  export_token text not null unique check (char_length(export_token) >= 32),
  rotated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.listing_ical_feeds (
  id text primary key,
  listing_id text not null references public.listings(id) on delete cascade,
  host_id text not null references public.profiles(id) on delete restrict,
  host_auth_uid uuid references auth.users(id) on delete set null,
  source_platform text not null default 'other'
    check (source_platform in ('airbnb', 'booking', 'other')),
  label text not null default '',
  feed_url text not null check (feed_url ~* '^https://'),
  enabled boolean not null default true,
  last_synced_at timestamptz,
  last_sync_status text not null default 'idle'
    check (last_sync_status in ('idle', 'ok', 'conflict', 'error')),
  last_sync_error text not null default '',
  events_count integer not null default 0 check (events_count >= 0),
  conflicts_count integer not null default 0 check (conflicts_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_listing_ical_feeds_id_listing unique (id, listing_id)
);

create index if not exists idx_listing_ical_feeds_listing
  on public.listing_ical_feeds (listing_id, enabled);

drop trigger if exists trg_listing_ical_feeds_updated_at on public.listing_ical_feeds;
create trigger trg_listing_ical_feeds_updated_at
  before update on public.listing_ical_feeds
  for each row execute function public.set_updated_at();

-- Enforce that listing_ical_feeds ALWAYS derives host_id/host_auth_uid from public.listings
-- (NEVER trusts client-supplied host_id) and cannot be moved to another listing
create or replace function public.trg_listing_ical_feeds_enforce_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_listing record;
begin
  if tg_op = 'UPDATE' and new.listing_id is distinct from old.listing_id then
    raise exception 'ICAL_FEED_LISTING_IMMUTABLE: Неможливо перенести iCal-фід на інший об''єкт'
      using errcode = '42501';
  end if;

  select id, host_id, host_auth_uid
  into v_listing
  from public.listings
  where id = new.listing_id
    and deleted_at is null
    and status <> 'deleted';

  if not found then
    raise exception 'Об''єкт % не знайдено або видалено', new.listing_id
      using errcode = 'P0002';
  end if;

  new.host_id := v_listing.host_id;
  new.host_auth_uid := v_listing.host_auth_uid;
  return new;
end;
$$;

revoke all on function public.trg_listing_ical_feeds_enforce_owner() from public, anon, authenticated;

drop trigger if exists listing_ical_feeds_enforce_owner on public.listing_ical_feeds;
create trigger listing_ical_feeds_enforce_owner
  before insert or update on public.listing_ical_feeds
  for each row
  execute function public.trg_listing_ical_feeds_enforce_owner();

create table if not exists public.listing_calendar_blocks (
  id text primary key,
  listing_id text not null references public.listings(id) on delete cascade,
  source_type text not null default 'ical_import'
    check (source_type in ('ical_import', 'manual')),
  feed_id text,
  source_platform text not null default 'other'
    check (source_platform in ('airbnb', 'booking', 'other')),
  external_uid text not null default '',
  summary text not null default 'External reservation',
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date > start_date),
  check (
    (source_type = 'ical_import' and feed_id is not null)
    or (source_type = 'manual' and feed_id is null)
  ),
  -- Composite FK mathematically guarantees a calendar block can NEVER reference another listing's feed
  constraint fk_calendar_blocks_feed_listing
    foreign key (feed_id, listing_id)
    references public.listing_ical_feeds (id, listing_id)
    on delete cascade
);

create index if not exists idx_listing_calendar_blocks_lookup
  on public.listing_calendar_blocks (listing_id, start_date, end_date);

create unique index if not exists uq_listing_calendar_blocks_feed_uid_dates
  on public.listing_calendar_blocks (feed_id, external_uid, start_date, end_date)
  where feed_id is not null;

drop trigger if exists trg_listing_calendar_blocks_updated_at on public.listing_calendar_blocks;
create trigger trg_listing_calendar_blocks_updated_at
  before update on public.listing_calendar_blocks
  for each row execute function public.set_updated_at();

-- Explicit iCal import conflict log (when an imported external event overlaps a confirmed ROVVELA booking)
create table if not exists public.listing_ical_sync_conflicts (
  id text primary key,
  listing_id text not null references public.listings(id) on delete cascade,
  feed_id text not null,
  source_platform text not null default 'other'
    check (source_platform in ('airbnb', 'booking', 'other')),
  external_uid text not null default '',
  start_date date not null,
  end_date date not null,
  conflicting_booking_id text not null references public.bookings(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  note text not null default '',
  detected_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by text,
  check (end_date > start_date),
  constraint fk_ical_conflicts_feed_listing
    foreign key (feed_id, listing_id)
    references public.listing_ical_feeds (id, listing_id)
    on delete cascade
);

create index if not exists idx_ical_conflicts_listing_status
  on public.listing_ical_sync_conflicts (listing_id, status, detected_at desc);

create unique index if not exists uq_ical_conflicts_open_feed_booking_dates
  on public.listing_ical_sync_conflicts (feed_id, conflicting_booking_id, start_date, end_date)
  where status = 'open';

-- Strict RLS & least-privilege table grants on all iCal tables
alter table public.listing_ical_tokens enable row level security;
alter table public.listing_ical_feeds enable row level security;
alter table public.listing_calendar_blocks enable row level security;
alter table public.listing_ical_sync_conflicts enable row level security;

revoke all on table
  public.listing_ical_tokens,
  public.listing_ical_feeds,
  public.listing_calendar_blocks,
  public.listing_ical_sync_conflicts
from public, anon, authenticated;

-- listing_ical_tokens: owner/admin read only; token creation/rotation via RPC
grant select on table public.listing_ical_tokens to authenticated;
grant all on table public.listing_ical_tokens to service_role;

-- listing_ical_feeds: owner/admin manage feeds for their own listings
grant select, insert, update, delete on table public.listing_ical_feeds to authenticated;
grant all on table public.listing_ical_feeds to service_role;

-- listing_calendar_blocks: NEVER readable by anon or other users (contains summary/external_uid)
grant select, insert, update, delete on table public.listing_calendar_blocks to authenticated;
grant all on table public.listing_calendar_blocks to service_role;

-- listing_ical_sync_conflicts: owner/admin can read and mark resolved/dismissed
grant select, update on table public.listing_ical_sync_conflicts to authenticated;
grant all on table public.listing_ical_sync_conflicts to service_role;

drop policy if exists "ical_tokens_owner_or_admin" on public.listing_ical_tokens;
create policy "ical_tokens_owner_or_admin"
  on public.listing_ical_tokens
  for select
  to authenticated
  using (
    public.is_admin()
    or public.is_listing_owner(listing_id)
  );

drop policy if exists "ical_feeds_owner_or_admin" on public.listing_ical_feeds;
create policy "ical_feeds_owner_or_admin"
  on public.listing_ical_feeds
  for all
  to authenticated
  using (
    public.is_admin()
    or public.is_listing_owner(listing_id)
  )
  with check (
    public.is_admin()
    or public.is_listing_owner(listing_id)
  );

-- PRIVACY: remove public SELECT on raw listing_calendar_blocks completely
drop policy if exists "calendar_blocks_public_select" on public.listing_calendar_blocks;
drop policy if exists "calendar_blocks_owner_or_admin_write" on public.listing_calendar_blocks;
drop policy if exists "calendar_blocks_owner_or_admin_all" on public.listing_calendar_blocks;
create policy "calendar_blocks_owner_or_admin_all"
  on public.listing_calendar_blocks
  for all
  to authenticated
  using (
    public.is_admin()
    or public.is_listing_owner(listing_id)
  )
  with check (
    public.is_admin()
    or public.is_listing_owner(listing_id)
  );

drop policy if exists "ical_conflicts_owner_or_admin_read" on public.listing_ical_sync_conflicts;
create policy "ical_conflicts_owner_or_admin_read"
  on public.listing_ical_sync_conflicts
  for select
  to authenticated
  using (
    public.is_admin()
    or public.is_listing_owner(listing_id)
  );

drop policy if exists "ical_conflicts_owner_or_admin_update" on public.listing_ical_sync_conflicts;
create policy "ical_conflicts_owner_or_admin_update"
  on public.listing_ical_sync_conflicts
  for update
  to authenticated
  using (
    public.is_admin()
    or public.is_listing_owner(listing_id)
  )
  with check (
    public.is_admin()
    or public.is_listing_owner(listing_id)
  );

-- Safe public availability function & security_invoker view (ZERO summary, ZERO external_uid, ZERO PII)
create or replace function public.get_public_listing_calendar_blocks(
  p_listing_id text default null
)
returns table (
  listing_id text,
  start_date date,
  end_date date,
  status text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    cb.listing_id,
    cb.start_date,
    cb.end_date,
    'unavailable'::text as status
  from public.listing_calendar_blocks cb
  join public.listings l on l.id = cb.listing_id
  where l.deleted_at is null
    and l.status in ('published', 'demo')
    and (p_listing_id is null or cb.listing_id = p_listing_id);
$$;

revoke all on function public.get_public_listing_calendar_blocks(text) from public;
grant execute on function public.get_public_listing_calendar_blocks(text) to anon, authenticated, service_role;

create or replace view public.public_listing_calendar_availability
with (security_invoker = true) as
  select listing_id, start_date, end_date, status
  from public.get_public_listing_calendar_blocks(null);

revoke all on table public.public_listing_calendar_availability from public;
grant select on table public.public_listing_calendar_availability to anon, authenticated, service_role;

-- Secret iCal export token rotation RPC (owner verified via real public.listings row)
create or replace function public.rotate_listing_ical_token(p_listing_id text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_token text;
begin
  if v_uid is null and auth.role() <> 'service_role' then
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

  if auth.role() <> 'service_role'
     and not public.is_admin()
     and not public.is_listing_owner(p_listing_id) then
    raise exception 'Not authorized to manage iCal export token for listing %', p_listing_id
      using errcode = '42501';
  end if;

  v_token := encode(gen_random_bytes(32), 'hex');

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

-- -----------------------------------------------------------------------------
-- 3. Bidirectional Database-Level Double-Booking Protection (Shared Listing Lock)
-- -----------------------------------------------------------------------------

-- 3a. Guard on public.bookings (covers INSERT & UPDATE of listing_id, status, check_in, check_out, is_test)
create or replace function public.trg_bookings_prevent_ical_overlap()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conflict_booking text;
  v_conflict_block record;
begin
  -- Test and demo bookings are isolated from live availability
  if coalesce(new.is_test, false) or coalesce(new.is_demo, false) then
    return new;
  end if;

  -- Enforce whenever entering or holding an active/blocking booking status
  if new.status not in ('confirmed', 'checked_in', 'awaiting_stay_confirmation') then
    return new;
  end if;

  -- Serialize ALL concurrent booking & iCal block writes using the SAME listing row lock
  perform 1
  from public.listings
  where id = new.listing_id
  for update;

  -- 1) Check overlapping active ROVVELA bookings (half-open interval [check_in, check_out))
  select b.id
  into v_conflict_booking
  from public.bookings b
  where b.listing_id = new.listing_id
    and b.id <> new.id
    and coalesce(b.is_test, false) = false
    and coalesce(b.is_demo, false) = false
    and b.status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation')
    and new.check_in < b.check_out
    and new.check_out > b.check_in
  limit 1;

  if v_conflict_booking is not null then
    raise exception 'DATES_ALREADY_BOOKED: Dates overlap with existing confirmed booking %', v_conflict_booking
      using errcode = '23P01';
  end if;

  -- 2) Check overlapping external iCal or manual range blocks
  select cb.id, cb.source_platform, cb.start_date, cb.end_date
  into v_conflict_block
  from public.listing_calendar_blocks cb
  where cb.listing_id = new.listing_id
    and new.check_in < cb.end_date
    and new.check_out > cb.start_date
  limit 1;

  if v_conflict_block.id is not null then
    raise exception 'DATES_BLOCKED_EXTERNAL_ICAL: Dates overlap with external calendar block (%: % to %)',
      v_conflict_block.source_platform, v_conflict_block.start_date, v_conflict_block.end_date
      using errcode = '23P01';
  end if;

  return new;
end;
$$;

revoke all on function public.trg_bookings_prevent_ical_overlap() from public, anon, authenticated;

drop trigger if exists bookings_prevent_ical_overlap on public.bookings;
create trigger bookings_prevent_ical_overlap
  before insert or update of listing_id, status, check_in, check_out, is_test, is_demo
  on public.bookings
  for each row
  execute function public.trg_bookings_prevent_ical_overlap();

-- 3b. Reverse guard on public.listing_calendar_blocks (uses the EXACT SAME listing row lock)
create or replace function public.trg_calendar_blocks_prevent_booking_overlap()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conflict_booking record;
  v_feed_listing_id text;
begin
  -- Serialize ALL concurrent iCal block & booking writes using the SAME listing row lock
  perform 1
  from public.listings
  where id = new.listing_id
  for update;

  -- Defense-in-depth alongside composite FK: feed MUST belong to the exact same listing
  if new.feed_id is not null then
    select f.listing_id
    into v_feed_listing_id
    from public.listing_ical_feeds f
    where f.id = new.feed_id;

    if not found or v_feed_listing_id <> new.listing_id then
      raise exception 'ICAL_FEED_OWNERSHIP_MISMATCH: Calendar block feed % does not belong to listing %',
        new.feed_id, new.listing_id
        using errcode = '23503';
    end if;
  end if;

  -- Block inserting/updating an external block that silently overlaps an active ROVVELA booking
  select b.id, b.check_in, b.check_out
  into v_conflict_booking
  from public.bookings b
  where b.listing_id = new.listing_id
    and coalesce(b.is_test, false) = false
    and coalesce(b.is_demo, false) = false
    and b.status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation')
    and new.start_date < b.check_out
    and new.end_date > b.check_in
  limit 1;

  if v_conflict_booking.id is not null then
    raise exception 'ICAL_BOOKING_CONFLICT: Calendar block (% to %) overlaps confirmed booking % (% to %)',
      new.start_date, new.end_date, v_conflict_booking.id, v_conflict_booking.check_in, v_conflict_booking.check_out
      using errcode = '23P01';
  end if;

  return new;
end;
$$;

revoke all on function public.trg_calendar_blocks_prevent_booking_overlap() from public, anon, authenticated;

drop trigger if exists calendar_blocks_prevent_booking_overlap on public.listing_calendar_blocks;
create trigger calendar_blocks_prevent_booking_overlap
  before insert or update of listing_id, feed_id, source_type, start_date, end_date
  on public.listing_calendar_blocks
  for each row
  execute function public.trg_calendar_blocks_prevent_booking_overlap();

-- 3c. Atomic iCal feed sync RPC: acquires shared listing lock, replaces non-conflicting blocks,
--     explicitly logs any booking overlap into listing_ical_sync_conflicts & notifies the owner.
create or replace function public.sync_listing_ical_feed_blocks_atomic(
  p_feed_id text,
  p_blocks jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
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
  if v_uid is null and auth.role() <> 'service_role' then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select *
  into v_feed
  from public.listing_ical_feeds
  where id = p_feed_id;

  if not found then
    raise exception 'iCal feed % not found', p_feed_id using errcode = 'P0002';
  end if;

  if auth.role() <> 'service_role'
     and not public.is_admin()
     and not public.is_listing_owner(v_feed.listing_id) then
    raise exception 'Not authorized to synchronize iCal feed %', p_feed_id using errcode = '42501';
  end if;

  -- Acquire the EXACT SAME listing row lock used by bookings_prevent_ical_overlap
  select id, title, host_id, host_auth_uid
  into v_listing
  from public.listings
  where id = v_feed.listing_id
  for update;

  if not found then
    raise exception 'Listing % not found', v_feed.listing_id using errcode = 'P0002';
  end if;

  -- Cleanly replace previous blocks from this feed only
  delete from public.listing_calendar_blocks
  where feed_id = v_feed.id
    and listing_id = v_feed.listing_id;

  -- Auto-resolve previously open conflicts for this feed before evaluating the fresh snapshot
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

      -- Check whether this external date range collides with an active ROVVELA booking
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
        -- Record explicit conflict instead of silently accepting overlapping external block
        insert into public.listing_ical_sync_conflicts (
          id,
          listing_id,
          feed_id,
          source_platform,
          external_uid,
          start_date,
          end_date,
          conflicting_booking_id,
          status,
          note
        )
        values (
          'icc-' || substr(md5(v_feed.id || ':' || v_conflict.id || ':' || v_start::text || ':' || v_end::text), 1, 14),
          v_feed.listing_id,
          v_feed.id,
          v_feed.source_platform,
          v_ext_uid,
          v_start,
          v_end,
          v_conflict.id,
          'open',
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

        -- Notify host about the calendar conflict (deduplicated)
        insert into public.notifications (
          id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
        )
        values (
          'ntf_' || replace(gen_random_uuid()::text, '-', ''),
          v_listing.host_id,
          v_listing.host_auth_uid,
          'host',
          'ical_sync_conflict',
          format('Конфлікт календаря iCal (%s)', v_conflict.id),
          format(
            'Під час синхронізації %s для «%s» виявлено перетин дат %s — %s із підтвердженим бронюванням %s. Перевірте календар.',
            v_feed.source_platform, coalesce(v_listing.title, v_listing.id), v_start, v_end, v_conflict.id
          ),
          'in_app',
          'not_applicable',
          v_conflict.id,
          false,
          '/host/calendar',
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
          id,
          listing_id,
          source_type,
          feed_id,
          source_platform,
          external_uid,
          summary,
          start_date,
          end_date,
          updated_at
        )
        values (
          v_blk_id,
          v_feed.listing_id,
          'ical_import',
          v_feed.id,
          v_feed.source_platform,
          v_ext_uid,
          v_summary,
          v_start,
          v_end,
          now()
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

-- -----------------------------------------------------------------------------
-- 4. Admin Full Listing Edit: Single Canonical RLS Policy + Unconditional Owner Immutability
-- -----------------------------------------------------------------------------

-- Drop duplicate permissive policy from earlier draft so Migration 0014 guards are never bypassed
drop policy if exists "listings_update_owner_or_admin" on public.listings;

-- Reaffirm single canonical UPDATE policy preserving all Migration 0014 deleted/demo/status guards
drop policy if exists listings_host_or_admin_update on public.listings;
create policy listings_host_or_admin_update
  on public.listings
  for update
  to authenticated
  using (
    public.is_admin()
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
    public.is_admin()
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

-- Unconditionally forbid modifying host_id OR host_auth_uid on UPDATE (even when OLD is NULL or '')
-- Runs for ALL callers including admins so NO RLS policy can bypass original owner immutability.
create or replace function public.trg_listings_preserve_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow explicit ownership migration ONLY via trusted service_role with opt-in session flag
  if (auth.role() = 'service_role' or current_user in ('postgres', 'supabase_admin'))
     and current_setting('app.allow_owner_transfer', true) = 'true' then
    return new;
  end if;

  if new.host_id is distinct from old.host_id
     or new.host_auth_uid is distinct from old.host_auth_uid then
    raise exception 'LISTING_OWNER_IMMUTABLE: Зміна власника оголошення (host_id або host_auth_uid) заборонена під час редагування'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.trg_listings_preserve_owner() from public, anon, authenticated;

drop trigger if exists listings_preserve_owner on public.listings;
create trigger listings_preserve_owner
  before update
  on public.listings
  for each row
  execute function public.trg_listings_preserve_owner();

notify pgrst, 'reload schema';
