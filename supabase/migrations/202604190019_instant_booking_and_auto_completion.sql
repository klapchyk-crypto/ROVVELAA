-- ============================================================================
-- Migration 0019 (Security & Integrity Hardened):
-- ROVVELA Instant Booking, Automatic Stay Completion & Verified Commission Guard
-- ============================================================================
-- Safe, additive, idempotent migration.
-- Preserves ALL historical bookings, commissions, payments, reviews, and logs.
-- NEVER deletes or mutates historical statuses (pending, rejected, cancelled,
-- no_show, completed, awaiting_stay_confirmation).
--
-- Schema alignment verified against Migrations 0001–0018:
--   - public.platform_settings (id = 'platform')
--   - public.profiles (auth_user_id, full_name, is_tester, commission_override_pct, new_bookings_restricted)
--   - public.listings (check_out_time, category, is_demo, is_test, deleted_at, accepted_payment_methods)
--   - public.seasonal_prices (listing_id, start_date, end_date, nightly_price)
--   - public.bookings (total_amount, commission_amount, actual_total_amount, expires_at, lifecycle_events)
--   - public.availability (listing_id, day, status, booking_id, host_auth_uid, reason)
--   - public.listing_calendar_blocks (listing_id, start_date, end_date, source_platform)
--   - public.commission_entries (status in accrued/partially_paid/paid/overdue/waived/adjusted/disputed, due_at timestamptz)
--   - public.notifications (dedupe_key unique partial index, is_test)
--
-- Security hardening:
--   1. All internal & automation SECURITY DEFINER functions explicitly REVOKE
--      EXECUTE from PUBLIC, anon, and authenticated, granting ONLY service_role.
--   2. Strict caller verification via auth.role() / public.is_admin() ONLY —
--      NEVER trusting owner identity inside SECURITY DEFINER functions.
--   3. Anti-future-time spoofing guard (p_reference_now > now() and
--      p_reference_date > today_kyiv are rejected) + advisory xact lock.
--   4. Strictly enforces p_is_test authorization (admin or approved tester +
--      test_mode_enabled = true, fail-closed default FALSE).
--   5. Separates Event A (automatic stay completion after real checkout_at)
--      from Event B (commission accrual strictly after verified actual stay).
--   6. Trigger blocks direct client tampering of ALL financial, ownership,
--      stay-verification, dispute-resolution & checkout fields, and ALWAYS
--      recalculates checkout_at server-side (Europe/Kyiv + DST accurate).
--   7. Remediates inherited SECURITY DEFINER authorization bypasses from
--      Migrations 0006, 0012, and 0017 directly in Migration 0019.
-- ============================================================================

-- 1. Additive columns on listings & bookings
alter table public.listings
  add column if not exists timezone text not null default 'Europe/Kyiv';

alter table public.bookings
  add column if not exists check_out_time text not null default '12:00',
  add column if not exists timezone text not null default 'Europe/Kyiv',
  add column if not exists checkout_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists auto_completed_at timestamptz,
  add column if not exists stay_verified_at timestamptz,
  add column if not exists stay_verified_by text
    check (stay_verified_by is null or stay_verified_by in ('host', 'host_payment', 'mutual_checkin', 'admin')),
  add column if not exists commission_eligible boolean;

-- 2. Helper to compute exact UTC checkout timestamp safely in SQL (DST-aware)
create or replace function public.compute_booking_checkout_at(
  p_check_out date,
  p_check_out_time text default '12:00',
  p_timezone text default 'Europe/Kyiv'
)
returns timestamptz
language plpgsql
stable
set search_path = public
as $$
declare
  v_time text := coalesce(nullif(trim(p_check_out_time), ''), '12:00');
  v_tz text := coalesce(nullif(trim(p_timezone), ''), 'Europe/Kyiv');
begin
  if v_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    v_time := '12:00';
  end if;
  begin
    return ((p_check_out::text || ' ' || v_time)::timestamp at time zone v_tz);
  exception when others then
    return ((p_check_out::text || ' ' || v_time)::timestamp at time zone 'Europe/Kyiv');
  end;
end;
$$;

revoke all on function public.compute_booking_checkout_at(date, text, text) from public, anon;
grant execute on function public.compute_booking_checkout_at(date, text, text) to authenticated, service_role;

-- Fail-closed default for TEST MODE (FALSE if platform_settings row or column is missing/NULL)
create or replace function public.is_test_mode_enabled()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select s.test_mode_enabled from public.platform_settings s where s.id = 'platform'),
    false
  );
$$;

revoke all on function public.is_test_mode_enabled() from public;
grant execute on function public.is_test_mode_enabled() to anon, authenticated, service_role;

-- Safe backfill of check_out_time, timezone, and checkout_at for existing bookings
update public.bookings b
set
  check_out_time = case
    when coalesce(nullif(trim(b.check_out_time), ''), '') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
         and b.check_out_time <> '12:00'
      then trim(b.check_out_time)
    when coalesce(nullif(trim(l.check_out_time), ''), '') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      then trim(l.check_out_time)
    else '12:00'
  end,
  timezone = coalesce(nullif(trim(b.timezone), ''), coalesce(nullif(trim(l.timezone), ''), 'Europe/Kyiv')),
  checkout_at = public.compute_booking_checkout_at(
    b.check_out,
    coalesce(nullif(trim(l.check_out_time), ''), nullif(trim(b.check_out_time), ''), '12:00'),
    coalesce(nullif(trim(b.timezone), ''), nullif(trim(l.timezone), ''), 'Europe/Kyiv')
  )
from public.listings l
where l.id = b.listing_id
  and b.checkout_at is null;

update public.bookings
set checkout_at = public.compute_booking_checkout_at(check_out, check_out_time, timezone)
where checkout_at is null;

-- Safe backfill of stay verification flags for historical already-confirmed completed bookings
-- (never mutates historical statuses, amounts, or existing commission entries)
update public.bookings b
set
  completed_at = coalesce(b.completed_at, b.host_stay_confirmed_at, b.dispute_resolved_at, b.updated_at),
  stay_verified_at = coalesce(
    b.stay_verified_at,
    b.host_stay_confirmed_at,
    b.mutual_checkin_confirmed_at,
    b.host_payment_marked_at,
    b.dispute_resolved_at
  ),
  stay_verified_by = coalesce(
    b.stay_verified_by,
    case
      when b.host_stay_confirmation = 'confirmed' then 'host'
      when b.mutual_checkin_confirmed_at is not null then 'mutual_checkin'
      when b.host_payment_status = 'owner_confirmed' then 'host_payment'
      when b.dispute_resolved_at is not null then 'admin'
      else null
    end
  ),
  commission_eligible = coalesce(
    b.commission_eligible,
    case
      when b.status in ('cancelled', 'rejected', 'no_show') then false
      when b.host_stay_confirmation = 'confirmed'
        or b.mutual_checkin_confirmed_at is not null
        or b.host_payment_status = 'owner_confirmed'
        or exists (select 1 from public.commission_entries ce where ce.booking_id = b.id)
        then true
      else null
    end
  )
where b.status in ('completed', 'early_checkout', 'cancelled', 'rejected', 'no_show')
  and (b.stay_verified_at is null or b.commission_eligible is null);

create index if not exists idx_bookings_auto_complete_scan
  on public.bookings (status, checkout_at)
  where is_test = false and is_demo = false and status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation');

create index if not exists idx_bookings_verified_commission_scan
  on public.bookings (status, checkout_at)
  where is_test = false and is_demo = false and status in ('completed', 'early_checkout') and commission_eligible is distinct from false;

-- Guarantee strictly ONE commission entry per booking at the database level
create unique index if not exists idx_commission_entries_booking_id_unique
  on public.commission_entries (booking_id);

-- 3. Hardened BEFORE INSERT OR UPDATE trigger:
--    - NEVER trusts SECURITY DEFINER function owner identity as caller proof.
--    - Authorizes privileged writes strictly via auth.role() = 'service_role',
--      active public.is_admin(), or transaction-local trusted RPC flag set ONLY
--      inside validated server-side SECURITY DEFINER RPCs.
--    - Blocks direct client tampering of ALL financial, ownership, schedule,
--      stay-verification, commission-eligibility & dispute-resolution fields.
--    - ALWAYS recalculates checkout_at server-side on INSERT, when NULL, or
--      whenever check_out, check_out_time, timezone, or checkout_at changes.
--    - Prevents premature stay completion before checkout_at and protects
--      closed/terminal booking integrity.
create or replace function public.enforce_booking_status_transitions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_service boolean := (coalesce(auth.role(), '') = 'service_role');
  v_is_admin boolean := false;
  v_is_trusted_rpc boolean := (coalesce(current_setting('rovvela.trusted_booking_rpc', true), '') = '1');
  v_is_privileged boolean := false;
  v_clean_time text;
  v_clean_tz text;
begin
  if auth.uid() is not null then
    v_is_admin := public.is_admin();
  end if;
  v_is_privileged := (v_is_service or v_is_admin or v_is_trusted_rpc);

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
    -- against direct client tampering (must pass through validated RPCs or admin/service_role)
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
    end if;
  end if;

  -- CRITICAL: ALWAYS recompute checkout_at server-side on INSERT, when NULL,
  -- or on UPDATE whenever check_out / check_out_time / timezone / checkout_at changes.
  -- Guarantees checkout_at can NEVER be spoofed or left stale even by privileged callers.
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
    -- Guard status transitions when status actually changes
    if new.status is distinct from old.status then
      -- Never allow completing a stay before its exact checkout_at timestamp unless server/admin explicitly resolves
      if new.status = 'completed' then
        if old.status in ('pending', 'awaiting_payment') and not v_is_admin and not v_is_service then
          raise exception 'Непідтверджене бронювання не може перейти безпосередньо у статус completed.'
            using errcode = '22023';
        end if;
        if not v_is_service and not v_is_admin and now() < new.checkout_at then
          raise exception 'Бронювання не може бути завершене до настання часу виїзду (%).', new.checkout_at
            using errcode = '22023';
        end if;
        if new.completed_at is null then
          new.completed_at := now();
        end if;
      end if;

      -- Guard no_show before checkout time for non-privileged clients
      if new.status = 'no_show' and not v_is_privileged and now() < new.checkout_at then
        raise exception 'Позначити, що проживання не відбулося, можна після настання часу виїзду (%).', new.checkout_at
          using errcode = '22023';
      end if;

      -- Prevent reopening closed terminal bookings by non-privileged clients
      if not v_is_privileged then
        if old.status in ('cancelled', 'rejected', 'no_show', 'early_checkout') then
          raise exception 'Закрите бронювання (%) неможливо перевести у статус %.', old.status, new.status
            using errcode = '42501';
        end if;
        -- Completed bookings may only open a dispute (needs_review) via direct update;
        -- owner no_show on unverified auto-complete must go through submit_stay_confirmation_atomic.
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

drop trigger if exists trg_enforce_booking_status_transitions on public.bookings;
create trigger trg_enforce_booking_status_transitions
  before insert or update on public.bookings
  for each row execute function public.enforce_booking_status_transitions();

-- 4. Update bidirectional overlap trigger to include active unexpired legacy pending/awaiting_payment bookings
--    (while excluding cancelled, rejected, no_show, completed, early_checkout)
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
  -- Test and demo bookings are strictly isolated from live calendar availability
  if coalesce(new.is_test, false) or coalesce(new.is_demo, false) then
    return new;
  end if;

  -- Enforce whenever entering or holding an active/blocking booking status
  if new.status not in ('confirmed', 'checked_in', 'awaiting_stay_confirmation', 'pending', 'awaiting_payment') then
    return new;
  end if;

  -- Ignore already-expired legacy pending/awaiting_payment rows
  if new.status in ('pending', 'awaiting_payment')
     and new.expires_at is not null
     and new.expires_at <= now() then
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
    and (
      b.status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation')
      or (
        b.status in ('pending', 'awaiting_payment')
        and (b.expires_at is null or b.expires_at > now())
      )
    )
    and new.check_in < b.check_out
    and new.check_out > b.check_in
  limit 1;

  if v_conflict_booking is not null then
    raise exception 'DATES_ALREADY_BOOKED: Ці дати вже зайняті, оберіть інші дати (%).', v_conflict_booking
      using errcode = '23P01';
  end if;

  -- 2) Check overlapping external iCal or manual range blocks in public.listing_calendar_blocks
  if to_regclass('public.listing_calendar_blocks') is not null then
    select cb.id, cb.source_platform, cb.start_date, cb.end_date
    into v_conflict_block
    from public.listing_calendar_blocks cb
    where cb.listing_id = new.listing_id
      and new.check_in < cb.end_date
      and new.check_out > cb.start_date
    limit 1;

    if v_conflict_block.id is not null then
      raise exception 'DATES_BLOCKED_EXTERNAL_ICAL: Обрані дати зайняті в синхронізованому зовнішньому календарі (%: % — %).',
        v_conflict_block.source_platform, v_conflict_block.start_date, v_conflict_block.end_date
        using errcode = '23P01';
    end if;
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

-- 5. Hardened Atomic Instant Booking RPC:
--    - Strict p_is_test RBAC (admin or approved tester + test_mode_enabled ONLY).
--    - Row lock FOR UPDATE on listing serializes concurrent requests atomically.
--    - Checks availability ('blocked'/'booked'), active bookings (including unexpired legacy pending),
--      and public.listing_calendar_blocks using half-open [check_in, check_out).
--    - Uses real schema tables/columns: platform_settings, seasonal_prices, profiles.auth_user_id,
--      listings.check_out_time, bookings.total_amount / commission_amount.
--    - Test bookings NEVER touch public.availability and NEVER create real commissions.
create or replace function public.create_booking_atomic(
  p_booking_id text,
  p_listing_id text,
  p_check_in date,
  p_check_out date,
  p_guests integer,
  p_initial_status text default 'confirmed',
  p_is_test boolean default false,
  p_payment_method text default 'cash'
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_listing public.listings%rowtype;
  v_profile public.profiles%rowtype;
  v_host_profile public.profiles%rowtype;
  v_settings public.platform_settings%rowtype;
  v_is_test boolean := false;
  v_can_use_test boolean := false;
  v_nights integer;
  v_day date;
  v_day_price numeric;
  v_base numeric := 0;
  v_extra numeric := 0;
  v_total numeric(12, 2) := 0;
  v_commission_pct numeric(5, 2) := 10.00;
  v_commission numeric(12, 2) := 0;
  v_method text := coalesce(nullif(trim(p_payment_method), ''), 'cash');
  v_checkout_time text := '12:00';
  v_timezone text := 'Europe/Kyiv';
  v_checkout_at timestamptz;
  v_inserted public.bookings%rowtype;
  v_conflict_count integer := 0;
  v_today_kyiv date := (now() at time zone 'Europe/Kyiv')::date;
  v_actor_name text;
begin
  if v_uid is null then
    raise exception 'Для бронювання потрібна авторизація.' using errcode = '42501';
  end if;

  if p_booking_id is null or length(trim(p_booking_id)) < 3 or length(trim(p_booking_id)) > 64 then
    raise exception 'Некоректний ідентифікатор бронювання.' using errcode = '22023';
  end if;

  if p_check_in is null or p_check_out is null or p_check_out <= p_check_in then
    raise exception 'Дата виїзду має бути пізніше за дату заїзду.' using errcode = '22023';
  end if;

  select * into v_profile
  from public.profiles
  where auth_user_id = v_uid
  limit 1;

  if not found then
    raise exception 'Профіль користувача не знайдено.' using errcode = '42501';
  end if;
  if v_profile.status <> 'active' then
    raise exception 'Заблоковані користувачі не можуть створювати бронювання.' using errcode = '42501';
  end if;

  -- Lock listing row FOR UPDATE to serialize concurrent Instant Booking & iCal writes
  select * into v_listing
  from public.listings
  where id = p_listing_id
    and (deleted_at is null)
    and status <> 'deleted'
  for update;

  if not found then
    raise exception 'Об''єкт не знайдено або видалено.' using errcode = 'P0002';
  end if;

  select * into v_settings
  from public.platform_settings
  where id = 'platform'
  limit 1;

  v_can_use_test := (
    (v_profile.role = 'admin' or coalesce(v_profile.is_tester, false) = true)
    and coalesce(v_settings.test_mode_enabled, false) = true
  );

  -- CRITICAL SECURITY GUARD: regular users can NEVER pass p_is_test=true to bypass calendar checks!
  if coalesce(p_is_test, false) or coalesce(v_listing.is_test, false) then
    if not v_can_use_test then
      raise exception 'Тестовий режим (TEST MODE) доступний лише адміністратору або дозволеному тестувальнику.'
        using errcode = '42501';
    end if;
    v_is_test := true;
  else
    v_is_test := false;
    if v_listing.status <> 'published' or coalesce(v_listing.is_demo, false) = true then
      raise exception 'Об''єкт недоступний для бронювання.' using errcode = '22023';
    end if;
  end if;

  -- Check host overdue commission restriction
  select * into v_host_profile
  from public.profiles
  where id = v_listing.host_id
     or (v_listing.host_auth_uid is not null and auth_user_id = v_listing.host_auth_uid)
  limit 1;

  if found and coalesce(v_host_profile.new_bookings_restricted, false) and not v_is_test then
    raise exception 'Прийом нових бронювань для цього власника тимчасово обмежено через прострочену комісію платформи.'
      using errcode = '42501';
  end if;

  v_nights := p_check_out - p_check_in;
  if p_check_in < v_today_kyiv then
    raise exception 'Дата заїзду не може бути в минулому.' using errcode = '22023';
  end if;
  if v_nights < greatest(1, coalesce(v_listing.min_nights, 1)) then
    raise exception 'Мінімальний термін — % ночей.', greatest(1, coalesce(v_listing.min_nights, 1))
      using errcode = '22023';
  end if;
  if p_guests is null or p_guests < 1 or p_guests > coalesce(v_listing.guests, 1) then
    raise exception 'Перевищено максимальну кількість гостей.' using errcode = '22023';
  end if;

  if v_method not in ('cash', 'card_to_owner', 'other_agreed') then
    v_method := coalesce(v_listing.accepted_payment_methods[1], 'cash');
  end if;

  if not v_is_test then
    -- 1. Check availability table (owner-blocked or already booked nights in [check_in, check_out))
    select count(*) into v_conflict_count
    from public.availability
    where listing_id = p_listing_id
      and day >= p_check_in
      and day < p_check_out
      and status in ('blocked', 'booked');

    if v_conflict_count > 0 then
      raise exception 'Ці дати вже зайняті, оберіть інші дати.' using errcode = '23P01';
    end if;

    -- 2. Check overlapping active bookings (including unexpired legacy pending / awaiting_payment;
    --    cancelled, rejected, no_show, completed do NOT block dates!)
    select count(*) into v_conflict_count
    from public.bookings
    where listing_id = p_listing_id
      and coalesce(is_test, false) = false
      and coalesce(is_demo, false) = false
      and (
        status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation')
        or (
          status in ('pending', 'awaiting_payment')
          and (expires_at is null or expires_at > now())
        )
      )
      and p_check_in < check_out
      and p_check_out > check_in;

    if v_conflict_count > 0 then
      raise exception 'Ці дати вже зайняті, оберіть інші дати.' using errcode = '23P01';
    end if;

    -- 3. Check external iCal & manual blocks in public.listing_calendar_blocks
    if to_regclass('public.listing_calendar_blocks') is not null then
      select count(*) into v_conflict_count
      from public.listing_calendar_blocks
      where listing_id = p_listing_id
        and p_check_in < end_date
        and p_check_out > start_date;

      if v_conflict_count > 0 then
        raise exception 'Обрані дати зайняті в синхронізованому зовнішньому календарі.' using errcode = '23P01';
      end if;
    end if;
  else
    -- Isolated TEST MODE overlap check: test bookings never touch live availability
    select count(*) into v_conflict_count
    from public.bookings
    where listing_id = p_listing_id
      and is_test = true
      and status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation', 'pending')
      and p_check_in < check_out
      and p_check_out > check_in;

    if v_conflict_count > 0 then
      raise exception 'Ці дати вже зайняті іншим тестовим бронюванням (TEST).' using errcode = '23P01';
    end if;
  end if;

  -- Server-authoritative nightly pricing from public.seasonal_prices + base listing price
  v_day := p_check_in;
  while v_day < p_check_out loop
    select sp.nightly_price
    into v_day_price
    from public.seasonal_prices sp
    where sp.listing_id = p_listing_id
      and v_day >= sp.start_date
      and v_day <= sp.end_date
    order by (sp.end_date - sp.start_date) asc, sp.nightly_price desc
    limit 1;

    v_base := v_base + coalesce(v_day_price, v_listing.price, 0);
    v_day := v_day + 1;
  end loop;

  if p_guests > coalesce(v_listing.included_guests, 2) then
    v_extra := (p_guests - coalesce(v_listing.included_guests, 2)) * coalesce(v_listing.extra_guest_fee, 0) * v_nights;
  end if;

  v_total := round(v_base + v_extra, 2);

  -- Effective commission priority: listing > individual host > category > global > 10%
  v_commission_pct := coalesce(
    v_listing.commission_override_pct,
    v_host_profile.commission_override_pct,
    (v_settings.category_commissions ->> v_listing.category)::numeric,
    v_settings.commission_pct,
    10.00
  );
  v_commission := round(v_total * v_commission_pct / 100.0, 2);

  v_checkout_time := coalesce(nullif(trim(v_listing.check_out_time), ''), '12:00');
  if v_checkout_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    v_checkout_time := '12:00';
  end if;
  v_timezone := coalesce(nullif(trim(v_listing.timezone), ''), 'Europe/Kyiv');
  v_checkout_at := public.compute_booking_checkout_at(p_check_out, v_checkout_time, v_timezone);
  v_actor_name := coalesce(nullif(trim(v_profile.full_name), ''), nullif(trim(v_profile.email), ''), 'Гість');

  -- Instant Booking: every new booking is immediately created as 'confirmed'
  perform set_config('rovvela.trusted_booking_rpc', '1', true);
  insert into public.bookings (
    id,
    listing_id,
    traveler_id,
    traveler_auth_uid,
    host_id,
    host_auth_uid,
    check_in,
    check_out,
    check_out_time,
    timezone,
    checkout_at,
    guests,
    nights,
    total_amount,
    commission_amount,
    commission_pct,
    provider_fee_pct,
    provider_fee,
    net_platform_revenue,
    currency,
    status,
    payment_status,
    payment_method,
    host_payment_status,
    host_stay_confirmation,
    traveler_stay_confirmation,
    is_demo,
    is_test,
    lifecycle_events
  ) values (
    trim(p_booking_id),
    p_listing_id,
    v_profile.id,
    v_uid,
    v_listing.host_id,
    v_listing.host_auth_uid,
    p_check_in,
    p_check_out,
    v_checkout_time,
    v_timezone,
    v_checkout_at,
    p_guests,
    v_nights,
    v_total,
    v_commission,
    v_commission_pct,
    0,
    0,
    v_commission,
    coalesce(v_listing.currency, 'UAH'),
    'confirmed',
    'unpaid',
    v_method,
    'awaiting_onsite',
    'pending',
    'pending',
    false,
    v_is_test,
    jsonb_build_array(
      jsonb_build_object(
        'id', 'ev_' || replace(gen_random_uuid()::text, '-', ''),
        'type', 'booking_auto_confirmed',
        'actorRole', 'traveler',
        'actorId', v_profile.id,
        'actorName', v_actor_name,
        'note', 'Миттєве бронювання підтверджено автоматично (' || p_check_in::text || ' — ' || p_check_out::text || ', виїзд до ' || v_checkout_time || ')',
        'at', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
      )
    )
  )
  returning * into v_inserted;
  perform set_config('rovvela.trusted_booking_rpc', '', true);

  -- Lock booked nights atomically in public.availability (LIVE bookings ONLY; test bookings NEVER touch live calendar)
  if not v_is_test then
    v_day := p_check_in;
    while v_day < p_check_out loop
      insert into public.availability (listing_id, day, status, booking_id, host_auth_uid, reason)
      values (p_listing_id, v_day, 'booked', v_inserted.id, v_listing.host_auth_uid, '')
      on conflict (listing_id, day) do update
        set status = 'booked',
            booking_id = excluded.booking_id,
            host_auth_uid = excluded.host_auth_uid,
            reason = ''
      where public.availability.status = 'available';

      if not found then
        raise exception 'Ці дати вже зайняті, оберіть інші дати.' using errcode = '23P01';
      end if;
      v_day := v_day + 1;
    end loop;
  end if;

  -- Deduplicated instant confirmation notifications for BOTH traveler (ZERO commission!) and host
  insert into public.notifications (
    id, user_id, user_auth_uid, role, event, title, body, channel, email_status, is_read, link, booking_id, dedupe_key, is_test, created_at
  ) values (
    'ntf_ib_tr_' || v_inserted.id,
    v_profile.id,
    v_uid,
    'traveler',
    'booking_confirmed',
    'Бронювання ' || v_inserted.id || ' підтверджено',
    'Ваше бронювання «' || v_listing.title || '» (' || p_check_in::text || ' — ' || p_check_out::text || ', гостей: ' || p_guests::text || ') автоматично підтверджено. Оплата проживання здійснюється напряму власнику.',
    'in_app',
    'not_applicable',
    false,
    '/account/bookings?booking=' || v_inserted.id,
    v_inserted.id,
    'booking_created:traveler:' || v_inserted.id,
    v_is_test,
    now()
  ) on conflict do nothing;

  insert into public.notifications (
    id, user_id, user_auth_uid, role, event, title, body, channel, email_status, is_read, link, booking_id, dedupe_key, is_test, created_at
  ) values (
    'ntf_ib_ho_' || v_inserted.id,
    v_listing.host_id,
    v_listing.host_auth_uid,
    'host',
    'booking_confirmed',
    'Нове підтверджене бронювання ' || v_inserted.id,
    'Нове миттєве бронювання об''єкта «' || v_listing.title || '» (' || p_check_in::text || ' — ' || p_check_out::text || ', гостей: ' || p_guests::text || '). Дати автоматично закрито в календарі.',
    'in_app',
    'not_applicable',
    false,
    '/host/bookings?booking=' || v_inserted.id,
    v_inserted.id,
    'booking_created:host:' || v_inserted.id,
    v_is_test,
    now()
  ) on conflict do nothing;

  return v_inserted;
end;
$$;

revoke all on function public.create_booking_atomic(text, text, date, date, integer, text, boolean, text) from public, anon;
grant execute on function public.create_booking_atomic(text, text, date, date, integer, text, boolean, text) to authenticated, service_role;

-- 6. Guarded internal commission accrual (canonical 2-arg signature — no ambiguous overloads!):
--    NEVER accrues merely because checkout time elapsed or because no complaint was filed!
--    Requires explicit verified actual stay proof:
--      (a) host confirmed actual stay (host_stay_confirmation = 'confirmed'), OR
--      (b) host confirmed direct payment received (host_payment_status = 'owner_confirmed'), OR
--      (c) mutual check-in confirmed (mutual_checkin_confirmed_at is not null), OR
--      (d) admin explicitly resolved a dispute to completed/early_checkout with commission_eligible = true.
--    Always enforces: real non-demo, non-test, no open dispute/issue/no_show, real checkout_at passed,
--    and strictly ONE commission entry per booking via unique index + ON CONFLICT DO NOTHING.
drop function if exists public.accrue_commission_for_booking_internal(public.bookings, timestamptz);

create or replace function public.accrue_commission_for_booking_internal(
  p_booking public.bookings,
  p_total_override numeric default null
)
returns public.commission_entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.commission_entries%rowtype;
  v_listing public.listings%rowtype;
  v_settings public.platform_settings%rowtype;
  v_effective_total numeric(12, 2);
  v_pct numeric(5, 2);
  v_amount numeric(12, 2);
  v_due_days integer := 14;
  v_checkout_at timestamptz;
  v_stay_verified boolean := false;
  v_inserted public.commission_entries%rowtype;
begin
  -- Defense-in-depth: strictly service_role or validated internal booking RPC context
  if coalesce(auth.role(), '') <> 'service_role'
     and coalesce(current_setting('rovvela.trusted_booking_rpc', true), '') <> '1' then
    raise exception 'INTERNAL_RPC_FORBIDDEN: Внутрішнє нарахування комісії дозволено лише серверному процесу.'
      using errcode = '42501';
  end if;

  -- Test and demo bookings NEVER create real commission liabilities
  if coalesce(p_booking.is_test, false) or coalesce(p_booking.is_demo, false) then
    return null;
  end if;

  select * into v_listing
  from public.listings
  where id = p_booking.listing_id
  limit 1;
  if found and (coalesce(v_listing.is_demo, false) or coalesce(v_listing.is_test, false)) then
    return null;
  end if;

  -- Strict status & dispute/issue guards
  if p_booking.status not in ('completed', 'early_checkout') then
    return null;
  end if;
  if p_booking.commission_eligible = false then
    return null;
  end if;
  if p_booking.dispute_opened_at is not null and p_booking.dispute_resolved_at is null then
    return null;
  end if;
  if coalesce(p_booking.host_stay_confirmation, 'pending') in ('no_show', 'issue') then
    return null;
  end if;
  if coalesce(p_booking.traveler_stay_confirmation, 'pending') in ('no_show', 'issue') then
    return null;
  end if;
  if coalesce(p_booking.host_checkin_status, 'pending') in ('no_show', 'issue') then
    return null;
  end if;
  if coalesce(p_booking.traveler_checkin_status, 'pending') in ('no_show', 'issue') then
    return null;
  end if;
  if coalesce(p_booking.host_payment_status, 'awaiting_onsite') = 'disputed'
     and p_booking.dispute_resolved_at is null then
    return null;
  end if;

  -- Never accrue before real check-out time (except admin-resolved early_checkout)
  v_checkout_at := coalesce(
    p_booking.checkout_at,
    public.compute_booking_checkout_at(p_booking.check_out, p_booking.check_out_time, p_booking.timezone)
  );
  if now() < v_checkout_at
     and not (p_booking.status = 'early_checkout' and p_booking.dispute_resolved_at is not null) then
    return null;
  end if;

  -- CRITICAL FINANCIAL RULE: Absence of a complaint is NOT proof of stay!
  -- Require explicit actual-stay verification before accruing commission.
  v_stay_verified := (
    p_booking.stay_verified_at is not null
    or p_booking.host_stay_confirmation = 'confirmed'
    or p_booking.host_payment_status = 'owner_confirmed'
    or p_booking.mutual_checkin_confirmed_at is not null
    or (
      coalesce(p_booking.commission_eligible, false) = true
      and p_booking.dispute_resolved_at is not null
      and length(trim(coalesce(p_booking.dispute_resolution, ''))) >= 5
    )
  );
  if not v_stay_verified then
    return null;
  end if;

  -- Idempotency check (also enforced at DB level by unique index on booking_id)
  select * into v_existing
  from public.commission_entries
  where booking_id = p_booking.id
  limit 1;
  if found then
    return v_existing;
  end if;

  select * into v_settings
  from public.platform_settings
  where id = 'platform'
  limit 1;
  v_due_days := greatest(1, coalesce(v_settings.commission_due_days, 14));

  v_effective_total := greatest(
    0,
    round(coalesce(p_total_override, p_booking.actual_total_amount, p_booking.total_amount, 0), 2)
  );
  v_pct := coalesce(p_booking.commission_pct, v_settings.commission_pct, 10.00);
  v_amount := round(v_effective_total * v_pct / 100.0, 2);

  insert into public.commission_entries (
    id,
    booking_id,
    listing_id,
    host_id,
    host_auth_uid,
    booking_total,
    commission_pct,
    commission_amount,
    paid_amount,
    currency,
    status,
    due_at,
    paid_at,
    is_test
  ) values (
    'CM-' || p_booking.id,
    p_booking.id,
    p_booking.listing_id,
    p_booking.host_id,
    p_booking.host_auth_uid,
    v_effective_total,
    v_pct,
    v_amount,
    0,
    coalesce(p_booking.currency, 'UAH'),
    case when v_amount <= 0 then 'paid' else 'accrued' end,
    now() + make_interval(days => v_due_days),
    case when v_amount <= 0 then now() else null end,
    false
  )
  on conflict (booking_id) do nothing
  returning * into v_inserted;

  if not found then
    select * into v_existing
    from public.commission_entries
    where booking_id = p_booking.id
    limit 1;
    return v_existing;
  end if;

  return v_inserted;
end;
$$;

revoke all on function public.accrue_commission_for_booking_internal(public.bookings, numeric) from public, anon, authenticated;
grant execute on function public.accrue_commission_for_booking_internal(public.bookings, numeric) to service_role;

-- 7. Update owner stay verification RPC so owners can confirm actual stay OR report no-show
--    after checkout — INCLUDING on an auto-completed unverified booking — without blocking normal bookings!
create or replace function public.submit_stay_confirmation_atomic(
  p_booking_id text,
  p_outcome text,
  p_note text default '',
  p_actual_nights integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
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
  if v_uid is null then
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

  -- Strictly listing owner (or admin)
  if not public.is_admin() and (v_booking.host_auth_uid is null or v_booking.host_auth_uid <> v_uid) then
    raise exception 'Підтвердити факт проживання після виїзду може лише власник житла.'
      using errcode = '42501';
  end if;

  -- Idempotent return if owner already confirmed actual stay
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

  -- Block changing an already-verified completed stay to no_show (must open dispute instead)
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

  select coalesce(nullif(trim(full_name), ''), nullif(trim(email), ''), 'Власник') into v_actor_name
  from public.profiles
  where auth_user_id = v_uid
  limit 1;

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
      'host',
      v_uid::text,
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

        -- Notify OWNER ONLY about commission accrual (deduplicated)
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
    -- p_outcome = 'no_show': stay did not happen -> close with ZERO commission
    v_next_status := 'no_show';
    v_events := public.append_booking_lifecycle_event_json(
      v_events,
      'booking_no_show',
      'host',
      v_uid::text,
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

-- 8. Update direct-payment mark RPC so owner confirming on-site payment marks stay verified
--    (while NEVER accruing commission before checkout or while disputed!)
create or replace function public.update_host_payment_status_atomic(
  p_booking_id text,
  p_status text,
  p_note text default ''
)
returns public.bookings
language plpgsql
security definer
set search_path = public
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

  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    if p_status = 'disputed' then
      if not v_is_host and not v_is_traveler then
        raise exception 'Недостатньо прав для відкриття спору по оплаті.' using errcode = '42501';
      end if;
    elsif not v_is_host then
      raise exception 'Позначати статус отримання оплати на місці може лише власник об''єкта.'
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

-- 9. Update admin-only dispute resolution RPC to explicitly lock commission_eligible
--    (so Cron NEVER accrues commission when admin resolved a dispute with p_accrue_commission = false!)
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
     and not public.is_admin() then
    raise exception 'Вирішувати спори може лише адміністратор ROVVELA CONTROL.' using errcode = '42501';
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

-- 10. Event A (Trusted Server-Only): Automatic Stay Completion after real check-out time
--     - ONLY callable by service_role / DB owner (NEVER anon or authenticated!).
--     - Rejects future p_reference_now > now() to prevent premature completion.
--     - Transitions undisputed ended stays to 'completed' & moves to History.
--     - Does NOT mark stay_verified_at or blindly accrue commission!
create or replace function public.auto_complete_ended_stays_atomic(
  p_reference_now timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz;
  v_booking public.bookings%rowtype;
  v_listing_title text;
  v_completed_count integer := 0;
  v_skipped_disputed integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'AUTOMATION_FORBIDDEN: Лише довірений серверний процес (service_role) може запускати автозавершення проживань.'
      using errcode = '42501';
  end if;

  if p_reference_now is not null and p_reference_now > now() then
    raise exception 'FUTURE_REFERENCE_TIME_FORBIDDEN: Заборонено передавати майбутній час (%) для дострокового завершення проживання.', p_reference_now
      using errcode = '22023';
  end if;

  v_now := coalesce(p_reference_now, now());

  for v_booking in
    select *
    from public.bookings
    where coalesce(is_test, false) = false
      and coalesce(is_demo, false) = false
      and status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation')
      and coalesce(
            checkout_at,
            public.compute_booking_checkout_at(check_out, check_out_time, timezone)
          ) <= v_now
    order by checkout_at asc nulls last
    for update skip locked
  loop
    -- Never hide or overwrite open disputes, complaints, no_show, or payment disputes
    if (v_booking.dispute_opened_at is not null and v_booking.dispute_resolved_at is null)
       or coalesce(v_booking.host_stay_confirmation, 'pending') in ('no_show', 'issue')
       or coalesce(v_booking.traveler_stay_confirmation, 'pending') in ('no_show', 'issue')
       or coalesce(v_booking.host_checkin_status, 'pending') in ('no_show', 'issue')
       or coalesce(v_booking.traveler_checkin_status, 'pending') in ('no_show', 'issue')
       or (coalesce(v_booking.host_payment_status, 'awaiting_onsite') = 'disputed' and v_booking.dispute_resolved_at is null) then
      v_skipped_disputed := v_skipped_disputed + 1;
      continue;
    end if;

    select title into v_listing_title from public.listings where id = v_booking.listing_id limit 1;
    v_listing_title := coalesce(v_listing_title, 'Об''єкт');

    update public.bookings
    set
      status = 'completed',
      completed_at = coalesce(completed_at, v_now),
      auto_completed_at = coalesce(auto_completed_at, v_now),
      lifecycle_events = coalesce(lifecycle_events, '[]'::jsonb) || jsonb_build_array(
        jsonb_build_object(
          'id', 'ev_' || replace(gen_random_uuid()::text, '-', ''),
          'type', 'stay_auto_completed',
          'actorRole', 'system',
          'actorName', 'ROVVELA',
          'note', 'Проживання автоматично завершено після настання часу виїзду',
          'at', to_char(v_now at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
        )
      ),
      updated_at = now()
    where id = v_booking.id
      and status in ('confirmed', 'checked_in', 'awaiting_stay_confirmation');

    if found then
      v_completed_count := v_completed_count + 1;

      -- Deduplicated completion notification for Traveler (ZERO commission!)
      insert into public.notifications (
        id, user_id, user_auth_uid, role, event, title, body, channel, email_status, is_read, link, booking_id, dedupe_key, is_test, created_at
      ) values (
        'ntf_comp_tr_' || v_booking.id,
        v_booking.traveler_id,
        v_booking.traveler_auth_uid,
        'traveler',
        'booking_completed',
        'Проживання ' || v_booking.id || ' завершено',
        'Ваше проживання в «' || v_listing_title || '» (' || v_booking.check_in::text || ' — ' || v_booking.check_out::text || ') автоматично завершено та перенесено в історію. Ви можете залишити відгук.',
        'in_app',
        'not_applicable',
        false,
        '/account/bookings?booking=' || v_booking.id,
        v_booking.id,
        'booking_completed:traveler:' || v_booking.id,
        false,
        now()
      ) on conflict do nothing;

      -- Deduplicated completion notification for Owner
      insert into public.notifications (
        id, user_id, user_auth_uid, role, event, title, body, channel, email_status, is_read, link, booking_id, dedupe_key, is_test, created_at
      ) values (
        'ntf_comp_ho_' || v_booking.id,
        v_booking.host_id,
        v_booking.host_auth_uid,
        'host',
        'booking_completed',
        'Проживання ' || v_booking.id || ' завершено',
        'Бронювання «' || v_listing_title || '» (' || v_booking.check_in::text || ' — ' || v_booking.check_out::text || ') автоматично завершено після часу виїзду та перенесено в історію.',
        'in_app',
        'not_applicable',
        false,
        '/host/bookings?booking=' || v_booking.id,
        v_booking.id,
        'booking_completed:host:' || v_booking.id,
        false,
        now()
      ) on conflict do nothing;
    end if;
  end loop;

  return jsonb_build_object(
    'autoCompletedStays', v_completed_count,
    'skippedDisputed', v_skipped_disputed,
    'referenceNow', v_now
  );
end;
$$;

revoke all on function public.auto_complete_ended_stays_atomic(timestamptz) from public, anon, authenticated;
grant execute on function public.auto_complete_ended_stays_atomic(timestamptz) to service_role;

-- 11. Event B (Trusted Server-Only & Strictly Guarded):
--     Accrue ROVVELA commission strictly ONCE per verified actual completed stay.
--     - ONLY callable by service_role / DB owner (NEVER anon or authenticated!).
--     - Rejects future p_reference_now > now().
--     - NEVER accrues purely because checkout time elapsed or because no complaint was filed!
--     - Requires verified actual stay (host_stay_confirmation='confirmed', host_payment_status='owner_confirmed',
--       mutual_checkin_confirmed_at, stay_verified_at, or admin dispute resolution with commission_eligible=true).
--     - External iCal blocks (listing_calendar_blocks) are NEVER queried and NEVER create commission.
create or replace function public.accrue_commissions_for_completed_stays_atomic(
  p_reference_now timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz;
  v_booking public.bookings%rowtype;
  v_entry public.commission_entries%rowtype;
  v_had_entry boolean := false;
  v_listing_title text;
  v_accrued_count integer := 0;
  v_skipped_unverified integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'AUTOMATION_FORBIDDEN: Лише довірений серверний процес (service_role) може нараховувати комісію.'
      using errcode = '42501';
  end if;

  if p_reference_now is not null and p_reference_now > now() then
    raise exception 'FUTURE_REFERENCE_TIME_FORBIDDEN: Заборонено передавати майбутній час (%) для дострокового нарахування комісії.', p_reference_now
      using errcode = '22023';
  end if;

  v_now := coalesce(p_reference_now, now());

  for v_booking in
    select b.*
    from public.bookings b
    left join public.commission_entries ce on ce.booking_id = b.id
    where coalesce(b.is_test, false) = false
      and coalesce(b.is_demo, false) = false
      and b.status in ('completed', 'early_checkout')
      and b.commission_eligible is distinct from false
      and ce.id is null
      and (b.dispute_opened_at is null or b.dispute_resolved_at is not null)
      and coalesce(b.host_stay_confirmation, 'pending') not in ('no_show', 'issue')
      and coalesce(b.traveler_stay_confirmation, 'pending') not in ('no_show', 'issue')
      and coalesce(b.host_checkin_status, 'pending') not in ('no_show', 'issue')
      and coalesce(b.traveler_checkin_status, 'pending') not in ('no_show', 'issue')
      and not (coalesce(b.host_payment_status, 'awaiting_onsite') = 'disputed' and b.dispute_resolved_at is null)
      and (
        coalesce(
          b.checkout_at,
          public.compute_booking_checkout_at(b.check_out, b.check_out_time, b.timezone)
        ) <= v_now
        or (b.status = 'early_checkout' and b.dispute_resolved_at is not null and b.commission_eligible = true)
      )
    order by b.checkout_at asc nulls last
    for update of b skip locked
  loop
    -- Require explicit verified actual stay proof (absence of complaint is NOT proof!)
    if not (
      v_booking.stay_verified_at is not null
      or v_booking.host_stay_confirmation = 'confirmed'
      or v_booking.host_payment_status = 'owner_confirmed'
      or v_booking.mutual_checkin_confirmed_at is not null
      or (
        coalesce(v_booking.commission_eligible, false) = true
        and v_booking.dispute_resolved_at is not null
        and length(trim(coalesce(v_booking.dispute_resolution, ''))) >= 5
      )
    ) then
      v_skipped_unverified := v_skipped_unverified + 1;
      continue;
    end if;

    select exists(
      select 1 from public.commission_entries where booking_id = v_booking.id
    ) into v_had_entry;
    if v_had_entry then
      continue;
    end if;

    v_entry := public.accrue_commission_for_booking_internal(v_booking, v_booking.actual_total_amount);
    if v_entry.id is not null then
      v_accrued_count := v_accrued_count + 1;

      select title into v_listing_title from public.listings where id = v_booking.listing_id limit 1;
      v_listing_title := coalesce(v_listing_title, 'Об''єкт');

      update public.bookings
      set lifecycle_events = coalesce(lifecycle_events, '[]'::jsonb) || jsonb_build_array(
        jsonb_build_object(
          'id', 'ev_' || replace(gen_random_uuid()::text, '-', ''),
          'type', 'commission_accrued',
          'actorRole', 'system',
          'actorName', 'ROVVELA',
          'note', 'Нараховано комісію ' || v_entry.commission_amount::text || ' ' || v_entry.currency || ' (' || v_entry.commission_pct::text || '%)',
          'at', to_char(v_now at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
        )
      ),
      updated_at = now()
      where id = v_booking.id;

      -- Notify OWNER ONLY about ROVVELA commission (NEVER visible to travelers!)
      insert into public.notifications (
        id, user_id, user_auth_uid, role, event, title, body, channel, email_status, is_read, link, booking_id, dedupe_key, is_test, created_at
      ) values (
        'ntf_comm_' || v_booking.id,
        v_booking.host_id,
        v_booking.host_auth_uid,
        'host',
        'commission_accrued',
        'Нараховано комісію за ' || v_booking.id,
        'Фактичне проживання в «' || v_listing_title || '» підтверджено. Нараховано комісію ROVVELA ' || v_entry.commission_amount::text || ' ' || v_entry.currency || ' (' || v_entry.commission_pct::text || '%). Сплатити до ' || v_entry.due_at::date::text || '.',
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
  end loop;

  return jsonb_build_object(
    'commissionsAccrued', v_accrued_count,
    'skippedUnverified', v_skipped_unverified,
    'referenceNow', v_now
  );
end;
$$;

revoke all on function public.accrue_commissions_for_completed_stays_atomic(timestamptz) from public, anon, authenticated;
grant execute on function public.accrue_commissions_for_completed_stays_atomic(timestamptz) to service_role;

-- 12. Unified scheduled automation runner (STRICTLY service_role / trusted server ONLY!)
--     - Drops legacy 1-arg overload so authenticated clients cannot bypass security.
--     - Rejects future p_reference_now / p_reference_date to prevent time spoofing.
--     - Uses pg_try_advisory_xact_lock to guarantee safe concurrent/parallel Cron execution.
drop function if exists public.run_stay_and_commission_automation(date);

create or replace function public.run_stay_and_commission_automation(
  p_reference_date date default null,
  p_reference_now timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today_kyiv date := (now() at time zone 'Europe/Kyiv')::date;
  v_now timestamptz;
  v_ref_date date;
  v_tomorrow date;
  v_settings public.platform_settings%rowtype;
  v_restrict_days integer := 14;
  v_complete_res jsonb;
  v_comm_res jsonb;
  v_booking record;
  v_entry record;
  v_checkin_reminders integer := 0;
  v_marked_overdue integer := 0;
  v_comm_reminders integer := 0;
  v_overdue_notices integer := 0;
  v_hosts_restricted integer := 0;
  v_listing_title text;
  v_got_lock boolean := false;
  v_inserted integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'AUTOMATION_FORBIDDEN: Запуск автоматичної перевірки дозволено лише довіреному серверному процесу (service_role).'
      using errcode = '42501';
  end if;

  if p_reference_now is not null and p_reference_now > now() then
    raise exception 'FUTURE_REFERENCE_TIME_FORBIDDEN: Заборонено передавати майбутній час (%).', p_reference_now
      using errcode = '22023';
  end if;

  if p_reference_date is not null and p_reference_date > v_today_kyiv then
    raise exception 'FUTURE_REFERENCE_DATE_FORBIDDEN: Заборонено передавати майбутню дату (%).', p_reference_date
      using errcode = '22023';
  end if;

  -- Serialize overlapping parallel Cron invocations safely
  select pg_try_advisory_xact_lock(hashtext('rovvela_stay_commission_automation')) into v_got_lock;
  if not v_got_lock then
    return jsonb_build_object(
      'ok', true,
      'skippedConcurrent', true,
      'referenceNow', now()
    );
  end if;

  v_now := least(
    coalesce(
      p_reference_now,
      case
        when p_reference_date is not null and p_reference_date < v_today_kyiv
          then ((p_reference_date::text || ' 23:59:59')::timestamp at time zone 'Europe/Kyiv')
        else now()
      end
    ),
    now()
  );
  v_ref_date := coalesce(p_reference_date, (v_now at time zone 'Europe/Kyiv')::date);
  v_tomorrow := v_ref_date + 1;

  select * into v_settings from public.platform_settings where id = 'platform' limit 1;
  v_restrict_days := greatest(1, coalesce(v_settings.overdue_restriction_days, 14));

  -- Step A: Auto-complete ended stays whose checkout_at <= v_now (separate atomic operation)
  v_complete_res := public.auto_complete_ended_stays_atomic(v_now);

  -- Step B: Strictly guarded commission accrual ONLY for verified actual completed stays
  v_comm_res := public.accrue_commissions_for_completed_stays_atomic(v_now);

  -- Step C: Upcoming check-in reminders (1 day before check-in, deduplicated)
  for v_booking in
    select b.*, l.title as listing_title
    from public.bookings b
    left join public.listings l on l.id = b.listing_id
    where coalesce(b.is_test, false) = false
      and coalesce(b.is_demo, false) = false
      and b.status = 'confirmed'
      and b.check_in = v_tomorrow
  loop
    v_listing_title := coalesce(v_booking.listing_title, 'Об''єкт');

    insert into public.notifications (
      id, user_id, user_auth_uid, role, event, title, body, channel, email_status, is_read, link, booking_id, dedupe_key, is_test, created_at
    ) values (
      'ntf_ci_tr_' || v_booking.id,
      v_booking.traveler_id,
      v_booking.traveler_auth_uid,
      'traveler',
      'checkin_reminder',
      'Нагадування про заїзд (' || v_booking.id || ')',
      'Ваш заїзд у «' || v_listing_title || '» заплановано на ' || v_booking.check_in::text || '. Оплата проживання здійснюється напряму власнику.',
      'in_app',
      'not_applicable',
      false,
      '/account/bookings?booking=' || v_booking.id,
      v_booking.id,
      'checkin_reminder:traveler:' || v_booking.id,
      false,
      now()
    ) on conflict do nothing;
    get diagnostics v_inserted = row_count;
    v_checkin_reminders := v_checkin_reminders + v_inserted;

    insert into public.notifications (
      id, user_id, user_auth_uid, role, event, title, body, channel, email_status, is_read, link, booking_id, dedupe_key, is_test, created_at
    ) values (
      'ntf_ci_ho_' || v_booking.id,
      v_booking.host_id,
      v_booking.host_auth_uid,
      'host',
      'checkin_reminder',
      'Найближчий заїзд гостя (' || v_booking.id || ')',
      'Гість заїжджає в «' || v_listing_title || '» ' || v_booking.check_in::text || '. Бронювання завершиться автоматично після часу виїзду (' || v_booking.check_out::text || ').',
      'in_app',
      'not_applicable',
      false,
      '/host/bookings?booking=' || v_booking.id,
      v_booking.id,
      'checkin_reminder:host:' || v_booking.id,
      false,
      now()
    ) on conflict do nothing;
  end loop;

  -- Step D: Commission due reminders, overdue transition, and host restrictions
  for v_entry in
    select *
    from public.commission_entries
    where coalesce(is_test, false) = false
      and status not in ('paid', 'waived', 'disputed')
      and (commission_amount - paid_amount) > 0
  loop
    if v_entry.due_at::date < v_ref_date then
      if v_entry.status <> 'overdue' then
        update public.commission_entries
        set status = 'overdue', updated_at = now()
        where id = v_entry.id;
        v_marked_overdue := v_marked_overdue + 1;
      end if;

      insert into public.notifications (
        id, user_id, user_auth_uid, role, event, title, body, channel, email_status, is_read, link, booking_id, dedupe_key, is_test, created_at
      ) values (
        'ntf_ovd_' || v_entry.booking_id,
        v_entry.host_id,
        v_entry.host_auth_uid,
        'host',
        'commission_overdue',
        'Прострочено сплату комісії (' || v_entry.booking_id || ')',
        'Комісія ' || (v_entry.commission_amount - v_entry.paid_amount)::text || ' ' || v_entry.currency || ' за бронювання ' || v_entry.booking_id || ' прострочена (строк: ' || v_entry.due_at::date::text || ').',
        'in_app',
        'not_applicable',
        false,
        '/host/commissions?booking=' || v_entry.booking_id,
        v_entry.booking_id,
        'commission_overdue:host:' || v_entry.booking_id,
        false,
        now()
      ) on conflict do nothing;
      get diagnostics v_inserted = row_count;
      v_overdue_notices := v_overdue_notices + v_inserted;

      if v_entry.due_at::date <= (v_ref_date - v_restrict_days) then
        update public.profiles
        set
          new_bookings_restricted = true,
          restriction_reason = 'Автоматичне обмеження через прострочення комісії понад ' || v_restrict_days::text || ' дн.',
          restricted_at = coalesce(restricted_at, now())
        where (id = v_entry.host_id or (v_entry.host_auth_uid is not null and auth_user_id = v_entry.host_auth_uid))
          and coalesce(new_bookings_restricted, false) = false;
        get diagnostics v_inserted = row_count;
        v_hosts_restricted := v_hosts_restricted + v_inserted;
      end if;
    elsif v_entry.due_at::date <= (v_ref_date + 3) then
      insert into public.notifications (
        id, user_id, user_auth_uid, role, event, title, body, channel, email_status, is_read, link, booking_id, dedupe_key, is_test, created_at
      ) values (
        'ntf_due_' || v_entry.booking_id,
        v_entry.host_id,
        v_entry.host_auth_uid,
        'host',
        'commission_due_reminder',
        'Нагадування про сплату комісії (' || v_entry.booking_id || ')',
        'До сплати залишилось ' || (v_entry.commission_amount - v_entry.paid_amount)::text || ' ' || v_entry.currency || ' за бронювання ' || v_entry.booking_id || '. Строк: ' || v_entry.due_at::date::text || '.',
        'in_app',
        'not_applicable',
        false,
        '/host/commissions?booking=' || v_entry.booking_id,
        v_entry.booking_id,
        'commission_due_reminder:host:' || v_entry.booking_id,
        false,
        now()
      ) on conflict do nothing;
      get diagnostics v_inserted = row_count;
      v_comm_reminders := v_comm_reminders + v_inserted;
    end if;
  end loop;

  return jsonb_build_object(
    'ok', true,
    'referenceDate', v_ref_date,
    'referenceNow', v_now,
    'autoCompletedStays', coalesce((v_complete_res->>'autoCompletedStays')::integer, 0),
    'skippedDisputed', coalesce((v_complete_res->>'skippedDisputed')::integer, 0),
    'commissionsAccrued', coalesce((v_comm_res->>'commissionsAccrued')::integer, 0),
    'skippedUnverified', coalesce((v_comm_res->>'skippedUnverified')::integer, 0),
    'checkInReminders', v_checkin_reminders,
    'markedOverdue', v_marked_overdue,
    'commissionReminders', v_comm_reminders,
    'overdueNotices', v_overdue_notices,
    'hostsRestricted', v_hosts_restricted
  );
end;
$$;

revoke all on function public.run_stay_and_commission_automation(date, timestamptz) from public, anon, authenticated;
grant execute on function public.run_stay_and_commission_automation(date, timestamptz) to service_role;

-- ============================================================================
-- 13. Security Remediation of Inherited SECURITY DEFINER Functions
--     (Migrations 0006, 0012, 0015, 0017)
--     Eliminates EVERY owner-identity caller check inside SECURITY DEFINER
--     functions so non-admin authenticated users can NEVER bypass admin/server
--     authorization on payments, commissions, host restrictions, or triggers.
-- ============================================================================

-- 13a. confirm_booking_payment_atomic (from Migration 0006): strictly service_role or active admin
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
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_updated public.bookings%rowtype;
  v_day date;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not public.is_admin() then
    raise exception 'Only service_role or admin may confirm verified payments'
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
revoke all on function public.submit_booking_pay_atomic(text, text, text, text, text) from public, anon;
grant execute on function public.submit_booking_pay_atomic(text, text, text, text, text) to authenticated, service_role;

-- 13b. cleanup_test_data_atomic (from Migration 0006): strictly service_role or active admin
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
     and not public.is_admin() then
    raise exception 'Тільки адміністратор може очищати тестові дані'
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

-- 13c. record_commission_payment_atomic (from Migration 0012): strictly service_role or active admin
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
     and not public.is_admin() then
    raise exception 'Підтверджувати отримання комісії може лише адміністратор'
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

-- 13d. adjust_commission_entry_atomic (from Migration 0012): strictly service_role or active admin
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
     and not public.is_admin() then
    raise exception 'Коригувати комісію може лише адміністратор'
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

-- 13e. set_host_commission_override_atomic (from Migration 0012): strictly service_role or active admin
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
     and not public.is_admin() then
    raise exception 'Змінювати індивідуальну комісію власника може лише адміністратор'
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

-- 13f. set_host_booking_restriction_atomic (from Migration 0012): strictly service_role or active admin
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
     and not public.is_admin() then
    raise exception 'Обмежувати прийом нових бронювань може лише адміністратор'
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

-- 13g. confirm_checkin_atomic (from Migration 0015): wrap validated update with trusted RPC flag
--      so mutual_checkin_confirmed_at remains strictly protected against direct client tampering
create or replace function public.confirm_checkin_atomic(
  p_booking_id text,
  p_outcome text default 'confirmed',
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_is_host boolean := false;
  v_is_traveler boolean := false;
  v_actor_role text;
  v_actor_name text := '';
  v_clean_note text := trim(coalesce(p_note, ''));
  v_host_ci text;
  v_trav_ci text;
  v_next_status text;
  v_mutual_at timestamptz;
  v_events jsonb;
  v_listing_title text := 'Об''єкт';
begin
  if v_uid is null then
    raise exception 'Потрібна авторизація для підтвердження заселення' using errcode = '42501';
  end if;

  if p_outcome not in ('confirmed', 'no_show', 'issue') then
    raise exception 'Непідтримуваний статус підтвердження заселення: %', p_outcome using errcode = '22023';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання % не знайдено', p_booking_id using errcode = 'P0002';
  end if;

  v_is_host := (v_booking.host_auth_uid is not null and v_booking.host_auth_uid = v_uid);
  v_is_traveler := (v_booking.traveler_auth_uid is not null and v_booking.traveler_auth_uid = v_uid);

  if not v_is_host and not v_is_traveler then
    raise exception 'Підтвердити заселення може лише гість або власник цього бронювання' using errcode = '42501';
  end if;

  if v_is_host and v_is_traveler then
    raise exception 'Одна й та сама особа не може підтверджувати заселення за обидві сторони' using errcode = '42501';
  end if;

  v_actor_role := case when v_is_host then 'host' else 'traveler' end;

  if not v_is_host and p_outcome = 'no_show' then
    raise exception 'Статус «Незаїзд» може зафіксувати лише власник об''єкта' using errcode = '42501';
  end if;

  if v_booking.status in ('cancelled', 'rejected', 'completed', 'no_show', 'early_checkout') then
    raise exception 'Це бронювання вже закрито' using errcode = '22023';
  end if;

  if v_booking.status in ('pending', 'awaiting_payment') then
    raise exception 'Підтвердити заселення можна лише після підтвердження бронювання власником' using errcode = '22023';
  end if;

  if v_is_host and v_booking.host_checkin_status = p_outcome then
    return jsonb_build_object(
      'ok', true, 'idempotent', true, 'bookingId', p_booking_id, 'status', v_booking.status,
      'hostCheckInStatus', v_booking.host_checkin_status, 'travelerCheckInStatus', v_booking.traveler_checkin_status,
      'mutualConfirmed', (v_booking.mutual_checkin_confirmed_at is not null), 'commissionAccrued', false
    );
  end if;

  if v_is_traveler and v_booking.traveler_checkin_status = p_outcome then
    return jsonb_build_object(
      'ok', true, 'idempotent', true, 'bookingId', p_booking_id, 'status', v_booking.status,
      'hostCheckInStatus', v_booking.host_checkin_status, 'travelerCheckInStatus', v_booking.traveler_checkin_status,
      'mutualConfirmed', (v_booking.mutual_checkin_confirmed_at is not null), 'commissionAccrued', false
    );
  end if;

  select coalesce(full_name, email, '') into v_actor_name
  from public.profiles where auth_user_id = v_uid limit 1;

  select coalesce(title, 'Об''єкт') into v_listing_title
  from public.listings where id = v_booking.listing_id;

  v_host_ci := case when v_is_host then p_outcome else v_booking.host_checkin_status end;
  v_trav_ci := case when v_is_traveler then p_outcome else v_booking.traveler_checkin_status end;
  v_events := v_booking.lifecycle_events;
  v_next_status := v_booking.status;
  v_mutual_at := v_booking.mutual_checkin_confirmed_at;

  v_events := public.append_booking_lifecycle_event_json(
    v_events,
    case
      when p_outcome = 'confirmed' and v_is_host then 'host_checkin_confirmed'
      when p_outcome = 'confirmed' and v_is_traveler then 'traveler_checkin_confirmed'
      when p_outcome = 'no_show' then 'checkin_no_show_reported'
      else 'checkin_issue_reported'
    end,
    v_actor_role, v_uid::text, v_actor_name, v_clean_note,
    jsonb_build_object('outcome', p_outcome)
  );

  perform set_config('rovvela.trusted_booking_rpc', '1', true);
  if p_outcome in ('no_show', 'issue')
     or v_host_ci in ('no_show', 'issue')
     or v_trav_ci in ('issue') then
    v_next_status := 'needs_review';
    update public.bookings
    set
      status = 'needs_review',
      host_checkin_status = v_host_ci,
      host_checkin_confirmed_at = case when v_is_host then now() else host_checkin_confirmed_at end,
      host_checkin_note = case when v_is_host then v_clean_note else host_checkin_note end,
      traveler_checkin_status = v_trav_ci,
      traveler_checkin_confirmed_at = case when v_is_traveler then now() else traveler_checkin_confirmed_at end,
      traveler_checkin_note = case when v_is_traveler then v_clean_note else traveler_checkin_note end,
      dispute_type = case when p_outcome = 'no_show' or v_host_ci = 'no_show' then 'no_show' else 'stay' end,
      dispute_reason = coalesce(
        nullif(v_clean_note, ''), nullif(dispute_reason, ''),
        case when p_outcome = 'no_show' then 'Власник повідомив про незаїзд при заселенні' else 'Повідомлено про проблему при заселенні' end
      ),
      dispute_opened_by = coalesce(dispute_opened_by, v_actor_role),
      dispute_opened_at = coalesce(dispute_opened_at, now()),
      lifecycle_events = v_events,
      updated_at = now()
    where id = p_booking_id;
  elsif v_host_ci = 'confirmed' and v_trav_ci = 'confirmed' then
    v_next_status := case when v_booking.status = 'awaiting_stay_confirmation' then 'awaiting_stay_confirmation' else 'checked_in' end;
    v_mutual_at := coalesce(v_booking.mutual_checkin_confirmed_at, now());
    v_events := public.append_booking_lifecycle_event_json(
      v_events, 'mutual_checkin_confirmed', 'system', 'system', 'ROVVELA',
      'Взаємне заселення підтверджено гостем і власником (комісія ще не нараховується)',
      jsonb_build_object('listingTitle', v_listing_title)
    );
    update public.bookings
    set
      status = v_next_status,
      checked_in_at = coalesce(checked_in_at, now()),
      mutual_checkin_confirmed_at = v_mutual_at,
      host_checkin_status = 'confirmed',
      host_checkin_confirmed_at = case when v_is_host then now() else host_checkin_confirmed_at end,
      host_checkin_note = case when v_is_host then v_clean_note else host_checkin_note end,
      traveler_checkin_status = 'confirmed',
      traveler_checkin_confirmed_at = case when v_is_traveler then now() else traveler_checkin_confirmed_at end,
      traveler_checkin_note = case when v_is_traveler then v_clean_note else traveler_checkin_note end,
      lifecycle_events = v_events,
      updated_at = now()
    where id = p_booking_id;
  else
    update public.bookings
    set
      host_checkin_status = v_host_ci,
      host_checkin_confirmed_at = case when v_is_host then now() else host_checkin_confirmed_at end,
      host_checkin_note = case when v_is_host then v_clean_note else host_checkin_note end,
      traveler_checkin_status = v_trav_ci,
      traveler_checkin_confirmed_at = case when v_is_traveler then now() else traveler_checkin_confirmed_at end,
      traveler_checkin_note = case when v_is_traveler then v_clean_note else traveler_checkin_note end,
      lifecycle_events = v_events,
      updated_at = now()
    where id = p_booking_id;
  end if;
  perform set_config('rovvela.trusted_booking_rpc', '', true);

  return jsonb_build_object(
    'ok', true, 'idempotent', false, 'bookingId', p_booking_id, 'status', v_next_status,
    'hostCheckInStatus', v_host_ci, 'travelerCheckInStatus', v_trav_ci,
    'mutualConfirmed', (v_mutual_at is not null), 'commissionAccrued', false
  );
end;
$$;

revoke all on function public.confirm_checkin_atomic(text, text, text) from public, anon;
grant execute on function public.confirm_checkin_atomic(text, text, text) to authenticated;

-- 13h. Commission batch history protection triggers (from Migration 0017): strictly service_role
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
    if coalesce(auth.role(), '') <> 'service_role' then
      raise exception 'COMMISSION_HISTORY_IMMUTABLE: Пряме видалення заявок на оплату комісії заборонено'
        using errcode = '42501';
    end if;
    return old;
  end if;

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

create or replace function public.trg_commission_batch_items_protect_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_batch_status text;
begin
  select status into v_batch_status
  from public.commission_payment_batches
  where id = old.batch_id;

  if tg_op = 'DELETE' then
    if coalesce(v_batch_status, '') = 'approved' or old.payment_id is not null then
      raise exception 'COMMISSION_HISTORY_IMMUTABLE: Видалення позицій підтвердженого платежу заборонено'
        using errcode = '42501';
    end if;
    if coalesce(auth.role(), '') <> 'service_role' then
      raise exception 'COMMISSION_HISTORY_IMMUTABLE: Пряме видалення позицій зведеного платежу заборонено'
        using errcode = '42501';
    end if;
    return old;
  end if;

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

-- 13i. approve_commission_payment_batch_atomic & reject_commission_payment_batch_atomic (from Migration 0017):
--      strictly service_role or active admin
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
     and not public.is_admin() then
    raise exception 'Only administrators can approve commission payment batches'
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
     and not public.is_admin() then
    raise exception 'Only administrators can reject commission payment batches'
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

-- 13j. trg_listings_preserve_owner (from Migration 0017): strictly service_role + opt-in flag
create or replace function public.trg_listings_preserve_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'service_role'
     and coalesce(current_setting('app.allow_owner_transfer', true), '') = 'true' then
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

notify pgrst, 'reload schema';
