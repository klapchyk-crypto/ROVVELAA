-- =============================================================================
-- ROVVELA Migration 0015: Full Booking Lifecycle, Mutual Check-In Confirmation,
-- Lifecycle Audit Timeline, Deduplicated Notifications & Web Push Subscriptions
-- =============================================================================
-- Additive, idempotent migration. Preserves all existing tables, bookings,
-- commissions, settlement claims, and direct-to-owner stay payment architecture.
-- =============================================================================

-- 1) Additive dual-side check-in, dispute attribution & lifecycle timeline columns on public.bookings
alter table public.bookings
  add column if not exists host_checkin_status text not null default 'pending'
    check (host_checkin_status in ('pending', 'confirmed', 'no_show', 'issue')),
  add column if not exists host_checkin_confirmed_at timestamptz,
  add column if not exists host_checkin_note text not null default '',
  add column if not exists traveler_checkin_status text not null default 'pending'
    check (traveler_checkin_status in ('pending', 'confirmed', 'issue')),
  add column if not exists traveler_checkin_confirmed_at timestamptz,
  add column if not exists traveler_checkin_note text not null default '',
  add column if not exists mutual_checkin_confirmed_at timestamptz,
  add column if not exists dispute_opened_by text
    check (dispute_opened_by is null or dispute_opened_by in ('traveler', 'host', 'admin', 'system')),
  add column if not exists dispute_resolved_by text not null default '',
  add column if not exists lifecycle_events jsonb not null default '[]'::jsonb;

-- Expand bookings.dispute_type CHECK constraint safely to include early_checkout, no_response, no_show
alter table public.bookings drop constraint if exists bookings_dispute_type_check;
alter table public.bookings
  add constraint bookings_dispute_type_check
  check (
    dispute_type is null
    or dispute_type in (
      'payment',
      'stay',
      'early_checkout',
      'no_response',
      'no_show',
      'cancellation',
      'other'
    )
  );

-- Backfill check-in columns safely for historical checked_in / completed bookings
update public.bookings
set
  host_checkin_status = 'confirmed',
  host_checkin_confirmed_at = coalesce(host_checkin_confirmed_at, checked_in_at)
where checked_in_at is not null
  and host_checkin_status = 'pending';

update public.bookings
set
  host_checkin_status = 'confirmed',
  host_checkin_confirmed_at = coalesce(host_checkin_confirmed_at, checked_in_at, host_stay_confirmed_at, updated_at),
  traveler_checkin_status = 'confirmed',
  traveler_checkin_confirmed_at = coalesce(traveler_checkin_confirmed_at, checked_in_at, traveler_stay_confirmed_at, updated_at),
  mutual_checkin_confirmed_at = coalesce(mutual_checkin_confirmed_at, checked_in_at, host_stay_confirmed_at, updated_at)
where status = 'completed'
  and mutual_checkin_confirmed_at is null
  and host_checkin_status in ('pending', 'confirmed')
  and traveler_checkin_status in ('pending', 'confirmed');

-- Guarantee strictly at most ONE commission entry per booking at the database index level
create unique index if not exists idx_commission_entries_booking_id_unique
  on public.commission_entries (booking_id);

-- 2) Notification deduplication key + unique partial index on public.notifications
alter table public.notifications
  add column if not exists dedupe_key text,
  add column if not exists push_status text not null default 'not_applicable'
    check (push_status in ('not_applicable', 'sent', 'browser_shown', 'unconfigured', 'failed'));

create unique index if not exists idx_notifications_user_dedupe_unique
  on public.notifications (user_id, role, dedupe_key)
  where dedupe_key is not null;

-- 3) Real Web Push subscriptions table with strict own-user RLS
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_auth_uid uuid not null,
  user_id text not null,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_push_subscriptions_user_auth_uid
  on public.push_subscriptions (user_auth_uid);

create index if not exists idx_push_subscriptions_user_id
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "push_subscriptions_select_own" on public.push_subscriptions;
create policy "push_subscriptions_select_own"
  on public.push_subscriptions
  for select
  to authenticated
  using (user_auth_uid = auth.uid() or public.is_admin());

drop policy if exists "push_subscriptions_insert_own" on public.push_subscriptions;
create policy "push_subscriptions_insert_own"
  on public.push_subscriptions
  for insert
  to authenticated
  with check (user_auth_uid = auth.uid());

drop policy if exists "push_subscriptions_update_own" on public.push_subscriptions;
create policy "push_subscriptions_update_own"
  on public.push_subscriptions
  for update
  to authenticated
  using (user_auth_uid = auth.uid())
  with check (user_auth_uid = auth.uid());

drop policy if exists "push_subscriptions_delete_own" on public.push_subscriptions;
create policy "push_subscriptions_delete_own"
  on public.push_subscriptions
  for delete
  to authenticated
  using (user_auth_uid = auth.uid() or public.is_admin());

grant select, insert, update, delete on table public.push_subscriptions to authenticated;
grant all on table public.push_subscriptions to service_role;

-- 4) Helper: append structured lifecycle event to booking.lifecycle_events
--    VOLATILE because it calls gen_random_uuid() and now().
create or replace function public.append_booking_lifecycle_event_json(
  p_existing jsonb,
  p_type text,
  p_actor_role text,
  p_actor_id text,
  p_actor_name text,
  p_note text default '',
  p_meta jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
volatile
set search_path = public
as $$
declare
  v_list jsonb := case when jsonb_typeof(p_existing) = 'array' then p_existing else '[]'::jsonb end;
  v_event jsonb;
begin
  v_event := jsonb_build_object(
    'id', 'ev_' || replace(gen_random_uuid()::text, '-', ''),
    'type', p_type,
    'actorRole', p_actor_role,
    'actorId', coalesce(p_actor_id, ''),
    'actorName', coalesce(p_actor_name, ''),
    'note', coalesce(p_note, ''),
    'at', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'meta', coalesce(p_meta, '{}'::jsonb)
  );
  return v_list || jsonb_build_array(v_event);
end;
$$;

-- 5) Harden accrue_commission_for_booking_internal:
--    * Enforces strict preconditions: commission can NEVER be accrued unless
--      (a) stay is mutually confirmed by BOTH host and traveler (with no check-in conflict), OR
--      (b) an admin explicitly resolved a dispute to 'completed' / 'early_checkout'.
--    * Uses booking_id uniqueness + ON CONFLICT DO NOTHING to guarantee strictly 1 accrual per booking.
--    * Never touches payment_status or host_payment_status (direct-to-owner settlement stays independent).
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
  v_settings public.platform_settings%rowtype;
  v_total numeric(12, 2);
  v_pct numeric(5, 2);
  v_amount numeric(12, 2);
  v_due_days integer;
  v_entry public.commission_entries%rowtype;
  v_mutually_confirmed boolean;
  v_admin_resolved boolean;
begin
  -- Strict duplicate protection first (idempotent return of existing single entry)
  select * into v_existing
  from public.commission_entries
  where booking_id = p_booking.id
  limit 1;
  if found then
    return v_existing;
  end if;

  if coalesce(p_booking.is_demo, false) then
    raise exception 'Комісія не нараховується для демонстраційних бронювань';
  end if;

  if p_booking.status not in ('completed', 'early_checkout') then
    raise exception 'Комісію можна нарахувати лише після завершення фактичного проживання (поточний статус: %)', p_booking.status;
  end if;

  v_mutually_confirmed := (
    p_booking.status = 'completed'
    and p_booking.host_stay_confirmation = 'confirmed'
    and p_booking.traveler_stay_confirmation = 'confirmed'
    and p_booking.host_checkin_status not in ('no_show', 'issue')
    and p_booking.traveler_checkin_status not in ('no_show', 'issue')
  );

  v_admin_resolved := (
    p_booking.dispute_resolved_at is not null
    and length(trim(coalesce(p_booking.dispute_resolution, ''))) >= 5
  );

  if not v_mutually_confirmed and not v_admin_resolved then
    raise exception 'Нарахування комісії заблоковано: потрібне взаємне підтвердження фактичного проживання обома сторонами або рішення адміністратора';
  end if;

  select * into v_settings from public.platform_settings where id = 'platform';
  v_due_days := greatest(1, coalesce(v_settings.commission_due_days, 14));

  v_total := greatest(0, round(coalesce(p_total_override, p_booking.actual_total_amount, p_booking.total_amount), 2));
  -- Always use the commission_pct locked on the booking (never retroactively re-read current rates)
  v_pct := coalesce(p_booking.commission_pct, 10.00);
  v_amount := round(v_total * v_pct / 100.0, 2);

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
    is_test
  )
  values (
    'CM-' || p_booking.id,
    p_booking.id,
    p_booking.listing_id,
    p_booking.host_id,
    p_booking.host_auth_uid,
    v_total,
    v_pct,
    v_amount,
    0,
    coalesce(p_booking.currency, 'UAH'),
    case when v_amount <= 0 then 'paid' else 'accrued' end,
    now() + make_interval(days => v_due_days),
    coalesce(p_booking.is_test, false)
  )
  on conflict (booking_id) do nothing
  returning * into v_entry;

  if not found then
    select * into v_entry from public.commission_entries where booking_id = p_booking.id limit 1;
  end if;

  return v_entry;
end;
$$;

-- Restrict direct execution of internal commission helper from client roles
revoke all on function public.accrue_commission_for_booking_internal(public.bookings, numeric) from public, anon, authenticated;

-- 6) Strict dual-side Check-In confirmation RPC (confirm_checkin_atomic)
-- Rules:
--   * Strictly verifies auth.uid() matches host_auth_uid OR traveler_auth_uid.
--   * Host CANNOT confirm on behalf of guest; guest CANNOT confirm on behalf of host.
--   * Admin CANNOT impersonate host or guest check-in (admins resolve disputes via resolve_booking_dispute_atomic).
--   * Acquires FOR UPDATE row lock to serialize concurrent clicks / parallel RPC calls.
--   * Single-side confirmation NEVER transitions to 'checked_in' with mutual_checkin_confirmed_at and NEVER accrues commission.
--   * Mutual confirmation sets status = 'checked_in', checked_in_at = now(), mutual_checkin_confirmed_at = now(), STILL zero commission.
--   * Idempotent: repeating the same party's confirmation returns idempotent = true without duplicate events.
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
    raise exception 'Потрібна авторизація для підтвердження заселення';
  end if;

  if p_outcome not in ('confirmed', 'no_show', 'issue') then
    raise exception 'Непідтримуваний статус підтвердження заселення: %', p_outcome;
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання % не знайдено', p_booking_id;
  end if;

  v_is_host := (v_booking.host_auth_uid is not null and v_booking.host_auth_uid = v_uid);
  v_is_traveler := (v_booking.traveler_auth_uid is not null and v_booking.traveler_auth_uid = v_uid);

  if not v_is_host and not v_is_traveler then
    raise exception 'Підтвердити заселення може лише гість або власник цього бронювання';
  end if;

  if v_is_host and v_is_traveler then
    raise exception 'Одна й та сама особа не може підтверджувати заселення за обидві сторони';
  end if;

  v_actor_role := case when v_is_host then 'host' else 'traveler' end;

  if not v_is_host and p_outcome = 'no_show' then
    raise exception 'Статус «Незаїзд» може зафіксувати лише власник об''єкта';
  end if;

  if v_booking.status in ('cancelled', 'rejected', 'completed', 'no_show', 'early_checkout') then
    raise exception 'Це бронювання вже закрито';
  end if;

  if v_booking.status in ('pending', 'awaiting_payment') then
    raise exception 'Підтвердити заселення можна лише після підтвердження бронювання власником';
  end if;

  -- Idempotency check (safe under concurrent/repeated clicks)
  if v_is_host and v_booking.host_checkin_status = p_outcome then
    return jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'bookingId', p_booking_id,
      'status', v_booking.status,
      'hostCheckInStatus', v_booking.host_checkin_status,
      'travelerCheckInStatus', v_booking.traveler_checkin_status,
      'mutualConfirmed', (v_booking.mutual_checkin_confirmed_at is not null),
      'commissionAccrued', false
    );
  end if;

  if v_is_traveler and v_booking.traveler_checkin_status = p_outcome then
    return jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'bookingId', p_booking_id,
      'status', v_booking.status,
      'hostCheckInStatus', v_booking.host_checkin_status,
      'travelerCheckInStatus', v_booking.traveler_checkin_status,
      'mutualConfirmed', (v_booking.mutual_checkin_confirmed_at is not null),
      'commissionAccrued', false
    );
  end if;

  select coalesce(full_name, email, '') into v_actor_name
  from public.profiles
  where auth_user_id = v_uid
  limit 1;

  select coalesce(title, 'Об''єкт') into v_listing_title
  from public.listings
  where id = v_booking.listing_id;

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
    v_actor_role,
    v_uid::text,
    v_actor_name,
    v_clean_note,
    jsonb_build_object('outcome', p_outcome)
  );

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
        nullif(v_clean_note, ''),
        nullif(dispute_reason, ''),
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
      v_events,
      'mutual_checkin_confirmed',
      'system',
      'system',
      'ROVVELA',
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
    -- Only one side confirmed check-in: keep current status, remind counterpart, NEVER accrue commission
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

  return jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'bookingId', p_booking_id,
    'status', v_next_status,
    'hostCheckInStatus', v_host_ci,
    'travelerCheckInStatus', v_trav_ci,
    'mutualConfirmed', (v_mutual_at is not null),
    'commissionAccrued', false
  );
end;
$$;

revoke all on function public.confirm_checkin_atomic(text, text, text) from public, anon;
grant execute on function public.confirm_checkin_atomic(text, text, text) to authenticated;

-- 7) Harden submit_stay_confirmation_atomic:
--    * Strict party isolation (host or traveler only — admins resolve disputes separately).
--    * Serializes concurrent/parallel requests via FOR UPDATE + idempotency checks.
--    * NEVER auto-marks payment_status = 'paid' or host_payment_status = 'owner_confirmed'
--      (direct guest-to-owner payment must be confirmed separately via update_host_payment_status_atomic).
--    * Blocks auto-completion & commission accrual if either party flagged check-in no_show/issue.
--    * Reconciles check-in confirmation flags cleanly when both parties mutually confirm actual stay
--      (preserving 100% compatibility with pre-0015 legacy bookings).
--    * Accrues commission strictly ONCE and logs commission_accrued ONLY when newly created.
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
  v_is_host boolean := false;
  v_is_traveler boolean := false;
  v_actor_role text;
  v_actor_name text := '';
  v_clean_note text := trim(coalesce(p_note, ''));
  v_host_conf text;
  v_trav_conf text;
  v_has_checkin_conflict boolean := false;
  v_next_status text;
  v_actual_nights integer := null;
  v_actual_total numeric(12, 2) := null;
  v_had_commission boolean := false;
  v_commission_created boolean := false;
  v_events jsonb;
begin
  if v_uid is null then
    raise exception 'Потрібна авторизація для підтвердження проживання';
  end if;

  if p_outcome not in ('confirmed', 'no_show', 'early_checkout', 'issue') then
    raise exception 'Непідтримуваний статус підтвердження: %', p_outcome;
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання % не знайдено', p_booking_id;
  end if;

  v_is_host := (v_booking.host_auth_uid is not null and v_booking.host_auth_uid = v_uid);
  v_is_traveler := (v_booking.traveler_auth_uid is not null and v_booking.traveler_auth_uid = v_uid);

  if not v_is_host and not v_is_traveler then
    raise exception 'Підтверджувати проживання можуть лише учасники бронювання (гість або власник)';
  end if;

  if v_is_host and v_is_traveler then
    raise exception 'Одна й та сама особа не може підтверджувати проживання за обидві сторони';
  end if;

  v_actor_role := case when v_is_host then 'host' else 'traveler' end;

  if v_booking.status in ('cancelled', 'rejected', 'completed', 'no_show', 'early_checkout') then
    -- Idempotent check if already completed and same party re-submits 'confirmed'
    if v_booking.status = 'completed' and p_outcome = 'confirmed' then
      select * into v_commission from public.commission_entries where booking_id = p_booking_id limit 1;
      return jsonb_build_object(
        'ok', true,
        'idempotent', true,
        'bookingId', p_booking_id,
        'status', v_booking.status,
        'hostStayConfirmation', v_booking.host_stay_confirmation,
        'travelerStayConfirmation', v_booking.traveler_stay_confirmation,
        'commissionAccrued', false,
        'commissionEntryId', v_commission.id,
        'booking', to_jsonb(v_booking),
        'commission', case when v_commission.id is not null then to_jsonb(v_commission) else null end
      );
    end if;
    raise exception 'Це бронювання вже закрито';
  end if;

  if v_booking.status in ('pending', 'awaiting_payment') then
    raise exception 'Підтвердити проживання можна лише після підтвердження бронювання';
  end if;

  if v_is_traveler and p_outcome = 'early_checkout' then
    raise exception 'Для мандрівника доступні статуси: підтвердити, незаїзд або проблема';
  end if;

  -- Idempotent repeat check (protects against double-clicks & parallel duplicate RPCs)
  if (v_is_host and v_booking.host_stay_confirmation = p_outcome) or
     (v_is_traveler and v_booking.traveler_stay_confirmation = p_outcome) then
    select * into v_commission from public.commission_entries where booking_id = p_booking_id limit 1;
    return jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'bookingId', p_booking_id,
      'status', v_booking.status,
      'hostStayConfirmation', v_booking.host_stay_confirmation,
      'travelerStayConfirmation', v_booking.traveler_stay_confirmation,
      'commissionAccrued', false,
      'commissionEntryId', v_commission.id,
      'booking', to_jsonb(v_booking),
      'commission', case when v_commission.id is not null then to_jsonb(v_commission) else null end
    );
  end if;

  select coalesce(full_name, email, '') into v_actor_name
  from public.profiles
  where auth_user_id = v_uid
  limit 1;

  v_host_conf := case when v_is_host then p_outcome else v_booking.host_stay_confirmation end;
  v_trav_conf := case when v_is_traveler then p_outcome else v_booking.traveler_stay_confirmation end;
  v_has_checkin_conflict := (
    v_booking.host_checkin_status in ('no_show', 'issue')
    or v_booking.traveler_checkin_status in ('issue')
  );

  v_events := public.append_booking_lifecycle_event_json(
    v_booking.lifecycle_events,
    case
      when v_is_host then 'host_stay_' || p_outcome
      else 'traveler_stay_' || p_outcome
    end,
    v_actor_role,
    v_uid::text,
    v_actor_name,
    v_clean_note,
    jsonb_build_object('outcome', p_outcome, 'actualNights', p_actual_nights)
  );

  if v_host_conf = 'confirmed' and v_trav_conf = 'confirmed' and not v_has_checkin_conflict then
    v_next_status := 'completed';
    v_events := public.append_booking_lifecycle_event_json(
      v_events,
      'stay_completed',
      'system',
      'system',
      'ROVVELA',
      'Фактичне проживання взаємно підтверджено обома сторонами',
      '{}'::jsonb
    );
  elsif v_host_conf = 'no_show' and v_trav_conf = 'no_show' then
    v_next_status := 'no_show';
    v_events := public.append_booking_lifecycle_event_json(
      v_events,
      'booking_no_show',
      'system',
      'system',
      'ROVVELA',
      'Обидві сторони зафіксували незаїзд. Комісія не нараховується.',
      '{}'::jsonb
    );
  elsif p_outcome in ('issue', 'early_checkout')
     or v_has_checkin_conflict
     or (v_host_conf <> 'pending' and v_trav_conf <> 'pending' and v_host_conf <> v_trav_conf) then
    v_next_status := 'needs_review';
    v_events := public.append_booking_lifecycle_event_json(
      v_events,
      'stay_needs_review',
      'system',
      'system',
      'ROVVELA',
      coalesce(
        nullif(v_clean_note, ''),
        case
          when p_outcome = 'early_checkout' then 'Достроковий виїзд — передано на перевірку адміністратору'
          when v_has_checkin_conflict then 'Наявний конфлікт на етапі заселення — передано на перевірку адміністратору'
          else 'Розбіжність у підтвердженні фактичного проживання — передано на перевірку адміністратору'
        end
      ),
      '{}'::jsonb
    );
  else
    v_next_status := 'awaiting_stay_confirmation';
  end if;

  if p_actual_nights is not null then
    v_actual_nights := greatest(0, least(v_booking.nights, p_actual_nights));
    if v_booking.nights > 0 then
      v_actual_total := round((v_booking.total_amount / v_booking.nights) * v_actual_nights, 2);
    end if;
  end if;

  -- Check before update/accrual (under FOR UPDATE lock) whether commission already exists
  select exists(
    select 1 from public.commission_entries where booking_id = p_booking_id
  ) into v_had_commission;

  -- IMPORTANT: Never auto-set payment_status = 'paid' or host_payment_status = 'owner_confirmed' here.
  -- Guest-to-owner direct payment is tracked separately via update_host_payment_status_atomic.
  update public.bookings
  set
    status = v_next_status,
    host_stay_confirmation = v_host_conf,
    host_stay_confirmed_at = case when v_is_host then now() else host_stay_confirmed_at end,
    host_stay_note = case when v_is_host then v_clean_note else host_stay_note end,
    traveler_stay_confirmation = v_trav_conf,
    traveler_stay_confirmed_at = case when v_is_traveler then now() else traveler_stay_confirmed_at end,
    traveler_stay_note = case when v_is_traveler then v_clean_note else traveler_stay_note end,
    -- Reconcile check-in confirmation flags when both sides mutually confirm actual completed stay
    host_checkin_status = case
      when v_next_status = 'completed' and host_checkin_status = 'pending' then 'confirmed'
      else host_checkin_status
    end,
    host_checkin_confirmed_at = case
      when v_next_status = 'completed' and host_checkin_confirmed_at is null then coalesce(checked_in_at, now())
      else host_checkin_confirmed_at
    end,
    traveler_checkin_status = case
      when v_next_status = 'completed' and traveler_checkin_status = 'pending' then 'confirmed'
      else traveler_checkin_status
    end,
    traveler_checkin_confirmed_at = case
      when v_next_status = 'completed' and traveler_checkin_confirmed_at is null then coalesce(checked_in_at, now())
      else traveler_checkin_confirmed_at
    end,
    checked_in_at = case
      when v_next_status = 'completed' then coalesce(checked_in_at, now())
      else checked_in_at
    end,
    mutual_checkin_confirmed_at = case
      when v_next_status = 'completed' then coalesce(mutual_checkin_confirmed_at, checked_in_at, now())
      else mutual_checkin_confirmed_at
    end,
    actual_nights = coalesce(v_actual_nights, actual_nights),
    actual_total_amount = coalesce(v_actual_total, actual_total_amount),
    host_payment_status = case
      when v_next_status = 'no_show' and host_payment_status = 'awaiting_onsite' then 'unconfirmed'
      else host_payment_status
    end,
    dispute_type = case
      when v_next_status = 'needs_review' then
        case
          when p_outcome = 'early_checkout' then 'early_checkout'
          when v_booking.host_checkin_status = 'no_show' then 'no_show'
          else coalesce(dispute_type, 'stay')
        end
      else dispute_type
    end,
    dispute_reason = case
      when v_next_status = 'needs_review' then
        coalesce(
          nullif(v_clean_note, ''),
          nullif(dispute_reason, ''),
          case when p_outcome = 'early_checkout' then 'Достроковий виїзд' else 'Розбіжність у підтвердженні проживання' end
        )
      else dispute_reason
    end,
    dispute_opened_by = case when v_next_status = 'needs_review' then coalesce(dispute_opened_by, v_actor_role) else dispute_opened_by end,
    dispute_opened_at = case when v_next_status = 'needs_review' then coalesce(dispute_opened_at, now()) else dispute_opened_at end,
    lifecycle_events = v_events,
    updated_at = now()
  where id = p_booking_id
  returning * into v_booking;

  if v_next_status = 'no_show' then
    delete from public.availability where booking_id = p_booking_id and status = 'booked';
  elsif v_next_status = 'completed' then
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
        'Нараховано комісію платформи за підтверджене проживання',
        jsonb_build_object(
          'commissionEntryId', v_commission.id,
          'commissionAmount', v_commission.commission_amount,
          'commissionPct', v_commission.commission_pct,
          'currency', v_commission.currency
        )
      )
      where id = p_booking_id
      returning * into v_booking;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'bookingId', p_booking_id,
    'status', v_next_status,
    'hostStayConfirmation', v_host_conf,
    'travelerStayConfirmation', v_trav_conf,
    'commissionAccrued', v_commission_created,
    'commissionEntryId', v_commission.id,
    'booking', to_jsonb(v_booking),
    'commission', case when v_commission.id is not null then to_jsonb(v_commission) else null end
  );
end;
$$;

revoke all on function public.submit_stay_confirmation_atomic(text, text, text, integer) from public, anon;
grant execute on function public.submit_stay_confirmation_atomic(text, text, text, integer) to authenticated;

-- 8) Upgrade resolve_booking_dispute_atomic:
--    * Admin / service_role only, serialized with FOR UPDATE.
--    * Supports 'completed', 'early_checkout', 'no_show', 'cancelled'.
--    * NEVER auto-marks payment_status = 'paid' or host_payment_status = 'owner_confirmed'.
--    * Records lifecycle_events + immutable public.admin_logs audit trail.
--    * Accrues commission strictly ONCE (only when resolved to completed/early_checkout with p_accrue_commission = true).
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
  v_actor public.profiles%rowtype;
  v_actor_name text := 'Адміністратор';
  v_booking public.bookings%rowtype;
  v_updated public.bookings%rowtype;
  v_commission public.commission_entries%rowtype;
  v_clean_resolution text := trim(coalesce(p_resolution, ''));
  v_adjusted_total numeric(12, 2);
  v_had_commission boolean := false;
  v_commission_created boolean := false;
  v_events jsonb;
begin
  if auth.role() <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin')
     and not public.is_admin() then
    raise exception 'Вирішувати спори може лише адміністратор ROVVELA CONTROL';
  end if;

  if p_final_status not in ('completed', 'early_checkout', 'no_show', 'cancelled') then
    raise exception 'Некоректний фінальний статус спору';
  end if;

  if length(v_clean_resolution) < 5 then
    raise exception 'Вкажіть обґрунтоване рішення адміністратора (щонайменше 5 символів)';
  end if;

  if p_adjusted_total is not null and p_adjusted_total < 0 then
    raise exception 'Скоригована сума не може бути від''ємною';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання не знайдено';
  end if;

  if v_uid is not null then
    select * into v_actor from public.profiles where auth_user_id = v_uid limit 1;
    v_actor_name := coalesce(nullif(v_actor.full_name, ''), nullif(v_actor.email, ''), 'Адміністратор');
  end if;

  v_adjusted_total := case
    when p_adjusted_total is not null then round(p_adjusted_total, 2)
    else coalesce(v_booking.actual_total_amount, v_booking.total_amount)
  end;

  select exists(
    select 1 from public.commission_entries where booking_id = p_booking_id
  ) into v_had_commission;

  v_events := public.append_booking_lifecycle_event_json(
    v_booking.lifecycle_events,
    'dispute_resolved',
    'admin',
    coalesce(v_actor.id, coalesce(v_uid::text, 'admin')),
    v_actor_name,
    'Рішення адміністратора (' || p_final_status || '): ' || v_clean_resolution,
    jsonb_build_object(
      'finalStatus', p_final_status,
      'accrueCommission', (p_accrue_commission and p_final_status in ('completed', 'early_checkout')),
      'adjustedTotal', v_adjusted_total
    )
  );

  -- Never auto-mark payment_status = 'paid' or host_payment_status = 'owner_confirmed'
  update public.bookings
  set status = p_final_status,
      actual_total_amount = v_adjusted_total,
      host_payment_status = case
        when p_final_status in ('cancelled', 'no_show') and host_payment_status in ('awaiting_onsite', 'disputed')
          then 'unconfirmed'
        else host_payment_status
      end,
      dispute_resolution = v_clean_resolution,
      dispute_resolved_by = v_actor_name,
      dispute_resolved_at = now(),
      lifecycle_events = v_events,
      updated_at = now()
  where id = p_booking_id
  returning * into v_updated;

  if p_final_status in ('cancelled', 'no_show') then
    delete from public.availability where booking_id = p_booking_id and status = 'booked';
    update public.commission_entries
    set status = 'waived',
        adjustment_reason = v_clean_resolution,
        adjusted_by = v_actor_name,
        updated_at = now()
    where booking_id = p_booking_id and paid_amount = 0;
  elsif p_accrue_commission and p_final_status in ('completed', 'early_checkout') then
    v_commission := public.accrue_commission_for_booking_internal(v_updated, v_adjusted_total);
    v_commission_created := (not v_had_commission and v_commission.id is not null);
    if v_commission_created then
      update public.bookings
      set lifecycle_events = public.append_booking_lifecycle_event_json(
        lifecycle_events,
        'commission_accrued',
        'system',
        'system',
        'ROVVELA',
        'За рішенням адміністратора нараховано комісію платформи',
        jsonb_build_object(
          'commissionEntryId', v_commission.id,
          'commissionAmount', v_commission.commission_amount,
          'currency', v_commission.currency
        )
      )
      where id = p_booking_id
      returning * into v_updated;
    end if;
  end if;

  insert into public.admin_logs (
    id,
    actor_id,
    actor_auth_uid,
    actor_name,
    action,
    target_type,
    target_id,
    result,
    metadata
  )
  values (
    'al_' || replace(gen_random_uuid()::text, '-', ''),
    coalesce(v_actor.id, 'admin'),
    v_uid,
    v_actor_name,
    'Вирішено спір по бронюванню -> ' || p_final_status,
    'booking',
    p_booking_id,
    'success',
    jsonb_build_object(
      'resolution', v_clean_resolution,
      'adjustedTotal', v_adjusted_total,
      'accrueCommission', (p_accrue_commission and p_final_status in ('completed', 'early_checkout')),
      'commissionEntryId', v_commission.id
    )
  );

  return jsonb_build_object(
    'ok', true,
    'booking', to_jsonb(v_updated),
    'commissionAccrued', v_commission_created,
    'commission', case when v_commission.id is not null then to_jsonb(v_commission) else null end
  );
end;
$$;

revoke all on function public.resolve_booking_dispute_atomic(text, text, text, boolean, numeric) from public, anon;
grant execute on function public.resolve_booking_dispute_atomic(text, text, text, boolean, numeric) to authenticated, service_role;

-- 9) Upgrade run_stay_and_commission_automation:
--    * Restores strict admin / service_role authorization guard.
--    * Uses correct platform_settings primary key ('platform').
--    * Excludes demo & test bookings from live automation.
--    * Deduplicates all check-in, post-stay, escalation & overdue commission notifications via dedupe_key.
--    * NEVER auto-completes stays or auto-accrues commissions when dates pass.
create or replace function public.run_stay_and_commission_automation(
  p_reference_date date default current_date
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ref date := coalesce(p_reference_date, current_date);
  v_window_days integer := 5;
  v_restrict_days integer := 14;
  v_checkin_reminders integer := 0;
  v_stay_requested integer := 0;
  v_stay_reminders integer := 0;
  v_escalated integer := 0;
  v_overdue_marked integer := 0;
  v_comm_reminders integer := 0;
  v_hosts_restricted integer := 0;
  v_b record;
  v_c record;
  v_admin record;
  v_title text;
  v_deadline date;
  v_inserted integer;
begin
  if auth.role() <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin')
     and not public.is_admin() then
    raise exception 'Запуск автоматичної перевірки доступний лише адміністратору або серверному планувальнику';
  end if;

  select
    greatest(1, coalesce(stay_confirmation_window_days, 5)),
    greatest(1, coalesce(overdue_restriction_days, 14))
  into v_window_days, v_restrict_days
  from public.platform_settings
  where id = 'platform';

  -- 1) Check-in reminders (1 day before & on check-in day)
  for v_b in
    select b.*, coalesce(l.title, 'Об''єкт') as listing_title
    from public.bookings b
    left join public.listings l on l.id = b.listing_id
    where coalesce(b.is_test, false) = false
      and coalesce(b.is_demo, false) = false
      and b.status = 'confirmed'
      and (b.check_in = v_ref + 1 or b.check_in = v_ref)
  loop
    v_title := v_b.listing_title;

    if v_b.check_in = v_ref then
      if v_b.traveler_checkin_status = 'pending' then
        insert into public.notifications (
          id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
        ) values (
          'ntf_' || replace(gen_random_uuid()::text, '-', ''),
          v_b.traveler_id, v_b.traveler_auth_uid, 'traveler', 'checkin_day_prompt',
          'День заселення: підтвердіть заїзд (' || v_b.id || ')',
          'Сьогодні ваш заїзд у «' || v_title || '» (' || v_b.check_in || '). Натисніть «Підтвердити заселення» у картці бронювання.',
          'in_app', 'not_applicable', v_b.id, false,
          '/account/bookings?booking=' || v_b.id,
          'checkin_day_prompt:traveler:' || v_b.id,
          now()
        )
        on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
        get diagnostics v_inserted = row_count;
        v_checkin_reminders := v_checkin_reminders + v_inserted;
      end if;

      if v_b.host_checkin_status = 'pending' then
        insert into public.notifications (
          id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
        ) values (
          'ntf_' || replace(gen_random_uuid()::text, '-', ''),
          v_b.host_id, v_b.host_auth_uid, 'host', 'checkin_day_prompt',
          'Сьогодні заїзд гостя (' || v_b.id || ')',
          'Сьогодні заїзд у «' || v_title || '» (' || v_b.check_in || '). Підтвердіть заселення у кабінеті власника.',
          'in_app', 'not_applicable', v_b.id, false,
          '/host/bookings?booking=' || v_b.id,
          'checkin_day_prompt:host:' || v_b.id,
          now()
        )
        on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
        get diagnostics v_inserted = row_count;
        v_checkin_reminders := v_checkin_reminders + v_inserted;
      end if;
    else
      insert into public.notifications (
        id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
      ) values (
        'ntf_' || replace(gen_random_uuid()::text, '-', ''),
        v_b.traveler_id, v_b.traveler_auth_uid, 'traveler', 'checkin_reminder',
        'Нагадування про заїзд (' || v_b.id || ')',
        'Завтра ваш заїзд у «' || v_title || '» (' || v_b.check_in || '). Оплата проживання здійснюється безпосередньо власнику.',
        'in_app', 'not_applicable', v_b.id, false,
        '/account/bookings?booking=' || v_b.id,
        'checkin_reminder:traveler:' || v_b.id,
        now()
      )
      on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
      get diagnostics v_inserted = row_count;
      v_checkin_reminders := v_checkin_reminders + v_inserted;

      insert into public.notifications (
        id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
      ) values (
        'ntf_' || replace(gen_random_uuid()::text, '-', ''),
        v_b.host_id, v_b.host_auth_uid, 'host', 'checkin_reminder',
        'Завтра заїзд гостя (' || v_b.id || ')',
        'Завтра заїзд гостя в «' || v_title || '» (' || v_b.check_in || '). У день заїзду підтвердіть заселення.',
        'in_app', 'not_applicable', v_b.id, false,
        '/host/bookings?booking=' || v_b.id,
        'checkin_reminder:host:' || v_b.id,
        now()
      )
      on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
      get diagnostics v_inserted = row_count;
      v_checkin_reminders := v_checkin_reminders + v_inserted;
    end if;
  end loop;

  -- 2) Post-checkout: request stay confirmation from both sides (NEVER auto-complete or auto-accrue)
  for v_b in
    select b.*, coalesce(l.title, 'Об''єкт') as listing_title
    from public.bookings b
    left join public.listings l on l.id = b.listing_id
    where coalesce(b.is_test, false) = false
      and coalesce(b.is_demo, false) = false
      and b.status in ('confirmed', 'checked_in')
      and b.check_out <= v_ref
  loop
    v_deadline := v_b.check_out + v_window_days;
    update public.bookings
    set
      status = 'awaiting_stay_confirmation',
      stay_confirmation_deadline_at = coalesce(stay_confirmation_deadline_at, (v_deadline::text || 'T23:59:59Z')::timestamptz),
      lifecycle_events = public.append_booking_lifecycle_event_json(
        lifecycle_events,
        'stay_confirmation_requested',
        'system',
        'system',
        'ROVVELA',
        'Запитано взаємне підтвердження завершення проживання до ' || v_deadline::text,
        jsonb_build_object('deadline', v_deadline::text)
      ),
      updated_at = now()
    where id = v_b.id;

    v_stay_requested := v_stay_requested + 1;

    insert into public.notifications (
      id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
    ) values (
      'ntf_' || replace(gen_random_uuid()::text, '-', ''),
      v_b.traveler_id, v_b.traveler_auth_uid, 'traveler', 'stay_confirmation_request',
      'Підтвердіть завершення проживання (' || v_b.id || ')',
      'Проживання у «' || v_b.listing_title || '» завершилось. Підтвердіть проживання до ' || v_deadline || ' або повідомте про проблему.',
      'in_app', 'not_applicable', v_b.id, false,
      '/account/bookings?booking=' || v_b.id,
      'stay_confirmation_request:traveler:' || v_b.id,
      now()
    )
    on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;

    insert into public.notifications (
      id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
    ) values (
      'ntf_' || replace(gen_random_uuid()::text, '-', ''),
      v_b.host_id, v_b.host_auth_uid, 'host', 'stay_confirmation_request',
      'Підтвердіть завершення проживання (' || v_b.id || ')',
      'Дата виїзду за бронюванням «' || v_b.listing_title || '» минула. Підтвердіть проживання до ' || v_deadline || ' або зафіксуйте незаїзд/проблему.',
      'in_app', 'not_applicable', v_b.id, false,
      '/host/bookings?booking=' || v_b.id,
      'stay_confirmation_request:host:' || v_b.id,
      now()
    )
    on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
  end loop;

  -- 3) Escalate unanswered stays past deadline to needs_review (silence NEVER auto-accrues commission)
  for v_b in
    select b.*, coalesce(l.title, 'Об''єкт') as listing_title
    from public.bookings b
    left join public.listings l on l.id = b.listing_id
    where coalesce(b.is_test, false) = false
      and coalesce(b.is_demo, false) = false
      and b.status = 'awaiting_stay_confirmation'
  loop
    v_deadline := coalesce(v_b.stay_confirmation_deadline_at::date, v_b.check_out + v_window_days);
    if v_deadline < v_ref then
      update public.bookings
      set
        status = 'needs_review',
        dispute_type = coalesce(dispute_type, 'no_response'),
        dispute_reason = coalesce(nullif(dispute_reason, ''), 'Сплив строк підтвердження проживання (' || v_deadline || ') без відповіді обох сторін'),
        dispute_opened_by = coalesce(dispute_opened_by, 'system'),
        dispute_opened_at = coalesce(dispute_opened_at, now()),
        lifecycle_events = public.append_booking_lifecycle_event_json(
          lifecycle_events,
          'stay_escalated_no_response',
          'system',
          'system',
          'ROVVELA',
          'Передано адміністратору: сплив строк підтвердження без відповіді обох сторін',
          jsonb_build_object('deadline', v_deadline::text)
        ),
        updated_at = now()
      where id = v_b.id;
      v_escalated := v_escalated + 1;

      -- Notify active admins for manual review
      for v_admin in
        select id, auth_user_id from public.profiles where role = 'admin' and status = 'active'
      loop
        insert into public.notifications (
          id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
        ) values (
          'ntf_' || replace(gen_random_uuid()::text, '-', ''),
          v_admin.id, v_admin.auth_user_id, 'admin', 'stay_needs_review',
          'Потрібна перевірка бронювання (' || v_b.id || ')',
          'Бронювання «' || v_b.listing_title || '» не отримало двостороннього підтвердження до ' || v_deadline || '. Потрібне рішення адміністратора.',
          'in_app', 'not_applicable', v_b.id, false,
          '/control/bookings?booking=' || v_b.id,
          'stay_escalated_no_response:admin:' || v_b.id || ':' || v_admin.id,
          now()
        )
        on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
      end loop;
    else
      if v_b.traveler_stay_confirmation = 'pending' then
        insert into public.notifications (
          id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
        ) values (
          'ntf_' || replace(gen_random_uuid()::text, '-', ''),
          v_b.traveler_id, v_b.traveler_auth_uid, 'traveler', 'stay_confirmation_reminder',
          'Нагадування: підтвердіть проживання (' || v_b.id || ')',
          'Будь ласка, підтвердіть факт проживання у «' || v_b.listing_title || '» до ' || v_deadline || '.',
          'in_app', 'not_applicable', v_b.id, false,
          '/account/bookings?booking=' || v_b.id,
          'stay_confirmation_reminder:traveler:' || v_b.id,
          now()
        )
        on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
        get diagnostics v_inserted = row_count;
        v_stay_reminders := v_stay_reminders + v_inserted;
      end if;

      if v_b.host_stay_confirmation = 'pending' then
        insert into public.notifications (
          id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
        ) values (
          'ntf_' || replace(gen_random_uuid()::text, '-', ''),
          v_b.host_id, v_b.host_auth_uid, 'host', 'stay_confirmation_reminder',
          'Нагадування: підтвердіть проживання (' || v_b.id || ')',
          'Будь ласка, підтвердіть завершення проживання в «' || v_b.listing_title || '» до ' || v_deadline || '.',
          'in_app', 'not_applicable', v_b.id, false,
          '/host/bookings?booking=' || v_b.id,
          'stay_confirmation_reminder:host:' || v_b.id,
          now()
        )
        on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
        get diagnostics v_inserted = row_count;
        v_stay_reminders := v_stay_reminders + v_inserted;
      end if;
    end if;
  end loop;

  -- 4) Commission overdue status & deduplicated unpaid commission reminders
  for v_c in
    select * from public.commission_entries
    where coalesce(is_test, false) = false
      and status not in ('paid', 'waived', 'cancelled')
      and (commission_amount - paid_amount) > 0
  loop
    if v_c.due_at::date < v_ref then
      if v_c.status <> 'overdue' then
        update public.commission_entries set status = 'overdue', updated_at = now() where id = v_c.id;
        v_overdue_marked := v_overdue_marked + 1;
      end if;

      insert into public.notifications (
        id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
      ) values (
        'ntf_' || replace(gen_random_uuid()::text, '-', ''),
        v_c.host_id, v_c.host_auth_uid, 'host', 'commission_overdue',
        'Прострочено сплату комісії (' || v_c.booking_id || ')',
        'Комісія ' || (v_c.commission_amount - v_c.paid_amount) || ' ' || v_c.currency || ' за бронювання ' || v_c.booking_id || ' прострочена.',
        'in_app', 'not_applicable', v_c.booking_id, false,
        '/host/commissions?booking=' || v_c.booking_id,
        'commission_overdue:host:' || v_c.booking_id,
        now()
      )
      on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
      get diagnostics v_inserted = row_count;
      v_comm_reminders := v_comm_reminders + v_inserted;

      if v_c.due_at::date <= (v_ref - v_restrict_days) then
        update public.profiles
        set
          new_bookings_restricted = true,
          restriction_reason = 'Автоматичне обмеження через прострочення комісії понад ' || v_restrict_days || ' дн.',
          restricted_at = coalesce(restricted_at, now())
        where id = v_c.host_id
          and coalesce(new_bookings_restricted, false) = false;
        get diagnostics v_inserted = row_count;
        v_hosts_restricted := v_hosts_restricted + v_inserted;
      end if;
    elsif v_c.due_at::date <= (v_ref + 3) then
      insert into public.notifications (
        id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
      ) values (
        'ntf_' || replace(gen_random_uuid()::text, '-', ''),
        v_c.host_id, v_c.host_auth_uid, 'host', 'commission_due_reminder',
        'Нагадування про сплату комісії (' || v_c.booking_id || ')',
        'До сплати залишилось ' || (v_c.commission_amount - v_c.paid_amount) || ' ' || v_c.currency || ' за бронювання ' || v_c.booking_id || '. Строк: ' || v_c.due_at::date || '.',
        'in_app', 'not_applicable', v_c.booking_id, false,
        '/host/commissions?booking=' || v_c.booking_id,
        'commission_due_reminder:host:' || v_c.booking_id,
        now()
      )
      on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
      get diagnostics v_inserted = row_count;
      v_comm_reminders := v_comm_reminders + v_inserted;
    end if;
  end loop;

  return jsonb_build_object(
    'ok', true,
    'referenceDate', v_ref,
    'checkInReminders', v_checkin_reminders,
    'stayConfirmationRequested', v_stay_requested,
    'stayConfirmationReminders', v_stay_reminders,
    'escalatedToReview', v_escalated,
    'markedOverdue', v_overdue_marked,
    'commissionReminders', v_comm_reminders,
    'hostsRestricted', v_hosts_restricted
  );
end;
$$;

revoke all on function public.run_stay_and_commission_automation(date) from public, anon;
grant execute on function public.run_stay_and_commission_automation(date) to authenticated, service_role;

notify pgrst, 'reload schema';
