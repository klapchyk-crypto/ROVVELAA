-- =============================================================================
-- ROVVELA Migration 0016: Simplified Booking Lifecycle, Owner-Only Post-Checkout
-- Stay Confirmation, Server-Side Transition Guard & Automated Single Commission
-- =============================================================================
-- Additive, idempotent migration.
-- Preserves all existing tables, users, listings, bookings, commissions,
-- payment records, and direct-to-owner settlement architecture.
-- =============================================================================

-- 1) Guarantee strictly ONE commission entry per booking at the database level
create unique index if not exists idx_commission_entries_booking_id_unique
  on public.commission_entries (booking_id);

-- 2) Server-side BEFORE UPDATE trigger enforcing valid booking status transitions
--    Prevents:
--      * Completing any future stay (current_date < check_out)
--      * Jumping directly from pending/awaiting_payment -> completed
--      * Re-opening or mutating closed terminal bookings by non-admins
--      * Tampering with total_amount, commission_pct, or commission_amount by non-admins
create or replace function public.enforce_booking_status_transitions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_privileged boolean;
begin
  v_is_privileged := (
    auth.role() = 'service_role'
    or current_user in ('postgres', 'supabase_admin')
    or public.is_admin()
  );

  -- Protect financial terms against client-side tampering
  if not v_is_privileged then
    if new.total_amount is distinct from old.total_amount
       or new.commission_pct is distinct from old.commission_pct
       or new.commission_amount is distinct from old.commission_amount then
      raise exception 'Фінансові параметри бронювання захищені від прямої зміни';
    end if;
  end if;

  -- Check status transitions only when status actually changes
  if new.status is distinct from old.status then
    -- Terminal statuses cannot be altered by non-privileged roles
    if not v_is_privileged
       and old.status in ('completed', 'cancelled', 'rejected', 'no_show', 'early_checkout') then
      raise exception 'Закрите бронювання (%) неможливо перевести у статус %', old.status, new.status;
    end if;

    -- Prevent completing a future stay (checkout date must have arrived)
    if new.status = 'completed' and current_date < new.check_out then
      raise exception 'Неможливо завершити майбутнє проживання до настання дати виїзду (%)', new.check_out;
    end if;

    -- Cannot jump directly from pending/awaiting_payment to completed without confirmation
    if new.status = 'completed' and old.status in ('pending', 'awaiting_payment') then
      raise exception 'Бронювання має бути спочатку підтверджене власником';
    end if;

    -- Cannot mark a future stay as no_show before checkout date (use cancel/reject instead)
    if new.status = 'no_show' and not v_is_privileged and current_date < new.check_out then
      raise exception 'Позначити, що проживання не відбулося, можна після настання дати виїзду (%)', new.check_out;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_booking_status_transitions on public.bookings;
create trigger trg_enforce_booking_status_transitions
  before update on public.bookings
  for each row
  execute function public.enforce_booking_status_transitions();

-- 3) Update accrue_commission_for_booking_internal:
--    * Idempotently returns existing entry without modifying existing financial records.
--    * Strictly forbids commission accrual before checkout date (current_date < check_out).
--    * Strictly forbids accrual for demo, cancelled, rejected, or no_show bookings.
--    * Requires completed stay confirmed by owner (or legacy admin-resolved historical record).
--    * Uses locked booking.commission_pct (listing > individual host > category > global) and total_amount.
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
  v_owner_confirmed boolean;
  v_legacy_resolved boolean;
begin
  -- Never duplicate or alter an already existing financial commission entry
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
    raise exception 'Комісія нараховується лише для завершених бронювань (поточний статус: %)', p_booking.status;
  end if;

  -- Strictly forbid commission accrual before the checkout date has arrived
  if p_booking.status = 'completed' and current_date < p_booking.check_out then
    raise exception 'Нарахування комісії заблоковано до настання дати виїзду (%)', p_booking.check_out;
  end if;

  v_owner_confirmed := (
    p_booking.status = 'completed'
    and p_booking.host_stay_confirmation = 'confirmed'
  );

  v_legacy_resolved := (
    p_booking.dispute_resolved_at is not null
    and length(trim(coalesce(p_booking.dispute_resolution, ''))) >= 5
  );

  if not v_owner_confirmed and not v_legacy_resolved then
    raise exception 'Нарахування комісії заблоковано: потрібне підтвердження власника, що проживання відбулося';
  end if;

  select * into v_settings from public.platform_settings where id = 'platform';
  v_due_days := greatest(1, coalesce(v_settings.commission_due_days, 14));

  v_total := greatest(0, round(coalesce(p_total_override, p_booking.actual_total_amount, p_booking.total_amount), 2));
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

revoke all on function public.accrue_commission_for_booking_internal(public.bookings, numeric) from public, anon, authenticated;

-- 4) Update confirm_booking_atomic & reject_booking_atomic to log clean lifecycle events
create or replace function public.confirm_booking_atomic(
  p_booking_id text
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_actor_name text := '';
  v_day date;
  v_conflict_count int;
begin
  if v_uid is null then
    raise exception 'Потрібна авторизація для підтвердження бронювання';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Бронювання не знайдено';
  end if;

  if not (v_booking.host_auth_uid = v_uid or public.is_admin()) then
    raise exception 'Недостатньо прав для підтвердження цього бронювання';
  end if;

  if v_booking.status in ('cancelled', 'rejected', 'completed', 'no_show', 'early_checkout') then
    raise exception 'Неможливо підтвердити закрите, скасоване або відхилене бронювання';
  end if;

  -- Idempotent if already confirmed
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
      raise exception 'Частина обраних дат закрита власником у календарі';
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
      raise exception 'Ці дати вже зайняті іншим підтвердженим бронюванням';
    end if;
  end if;

  select coalesce(full_name, email, '') into v_actor_name
  from public.profiles
  where auth_user_id = v_uid
  limit 1;

  update public.bookings
  set status = 'confirmed',
      expires_at = null,
      lifecycle_events = public.append_booking_lifecycle_event_json(
        lifecycle_events,
        'booking_confirmed',
        case when v_booking.host_auth_uid = v_uid then 'host' else 'admin' end,
        v_uid::text,
        v_actor_name,
        'Власник підтвердив заявку на бронювання',
        '{}'::jsonb
      ),
      updated_at = now()
  where id = p_booking_id
  returning * into v_booking;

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

grant execute on function public.confirm_booking_atomic(text) to authenticated;

create or replace function public.reject_booking_atomic(
  p_booking_id text,
  p_reason text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_actor_name text := '';
  v_clean_reason text := coalesce(nullif(trim(p_reason), ''), 'Відхилено власником');
begin
  if v_uid is null then
    raise exception 'Потрібна авторизація для відхилення бронювання';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Бронювання не знайдено';
  end if;

  if not (v_booking.host_auth_uid = v_uid or public.is_admin()) then
    raise exception 'Недостатньо прав для відхилення цього бронювання';
  end if;

  if v_booking.status in ('completed', 'cancelled', 'no_show', 'early_checkout') and not public.is_admin() then
    raise exception 'Закрите або скасоване бронювання неможливо відхилити';
  end if;

  if v_booking.status = 'rejected' then
    return v_booking;
  end if;

  select coalesce(full_name, email, '') into v_actor_name
  from public.profiles
  where auth_user_id = v_uid
  limit 1;

  update public.bookings
  set status = 'rejected',
      refund_reason = v_clean_reason,
      expires_at = null,
      lifecycle_events = public.append_booking_lifecycle_event_json(
        lifecycle_events,
        'booking_rejected',
        case when v_booking.host_auth_uid = v_uid then 'host' else 'admin' end,
        v_uid::text,
        v_actor_name,
        v_clean_reason,
        '{}'::jsonb
      ),
      updated_at = now()
  where id = p_booking_id
  returning * into v_booking;

  delete from public.availability
  where booking_id = p_booking_id
    and status = 'booked';

  return v_booking;
end;
$$;

grant execute on function public.reject_booking_atomic(text, text) to authenticated;

-- 5) Simplified owner-only post-checkout stay confirmation RPC
--    Reuses existing submit_stay_confirmation_atomic signature (no parallel RPC):
--    * Only the listing owner (host_auth_uid = auth.uid()) can confirm stay outcome.
--    * Strictly enforces current_date >= check_out (cannot complete a future stay).
--    * p_outcome = 'confirmed':
--        - Sets status = 'completed', host_stay_confirmation = 'confirmed'
--        - Automatically accrues ROVVELA commission strictly ONCE (never duplicates)
--        - Never auto-sets payment_status = 'paid' (direct guest-to-owner payment stays separate)
--    * p_outcome = 'no_show':
--        - Sets status = 'no_show', host_stay_confirmation = 'no_show'
--        - Records reason in host_stay_note & lifecycle_events
--        - Frees availability locks, accrues ZERO commission
--    * Fully idempotent under concurrent clicks / retries via FOR UPDATE lock.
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
begin
  if v_uid is null then
    raise exception 'Потрібна авторизація для підтвердження проживання';
  end if;

  if p_outcome not in ('confirmed', 'no_show') then
    raise exception 'Доступні лише два підсумки проживання: «Проживання відбулося» (confirmed) або «Проживання не відбулося» (no_show)';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Бронювання % не знайдено', p_booking_id;
  end if;

  -- Strictly owner-only: guest confirmation is no longer required
  if v_booking.host_auth_uid is null or v_booking.host_auth_uid <> v_uid then
    raise exception 'Підтвердити підсумок проживання після виїзду може лише власник житла';
  end if;

  -- Idempotent checks for already finalized bookings (safe against double-click / retries)
  if v_booking.status = 'completed' and p_outcome = 'confirmed' then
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

  if v_booking.status in ('cancelled', 'rejected', 'completed', 'no_show', 'early_checkout') then
    raise exception 'Це бронювання вже закрито';
  end if;

  if v_booking.status in ('pending', 'awaiting_payment') then
    raise exception 'Підтвердити проживання можна лише для підтвердженого бронювання';
  end if;

  -- CRITICAL SERVER GUARD: forbid completing or closing a stay before checkout date
  if current_date < v_booking.check_out then
    raise exception 'Підтвердити підсумок проживання можна лише після настання дати виїзду (%)', v_booking.check_out;
  end if;

  select coalesce(full_name, email, '') into v_actor_name
  from public.profiles
  where auth_user_id = v_uid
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
      coalesce(nullif(v_clean_note, ''), 'Власник підтвердив, що проживання відбулося'),
      jsonb_build_object('outcome', 'confirmed')
    );
    v_events := public.append_booking_lifecycle_event_json(
      v_events,
      'stay_completed',
      'system',
      'system',
      'ROVVELA',
      'Проживання завершено',
      '{}'::jsonb
    );

    -- Never auto-set payment_status = 'paid' or host_payment_status = 'owner_confirmed'
    update public.bookings
    set
      status = 'completed',
      host_stay_confirmation = 'confirmed',
      host_stay_confirmed_at = now(),
      host_stay_note = v_clean_note,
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
      end if;
    end if;
  else
    -- p_outcome = 'no_show': stay did not take place -> close without commission
    v_next_status := 'no_show';
    v_events := public.append_booking_lifecycle_event_json(
      v_events,
      'booking_no_show',
      'host',
      v_uid::text,
      v_actor_name,
      coalesce(nullif(v_clean_note, ''), 'Власник зазначив, що проживання не відбулося. Комісія не нараховується.'),
      jsonb_build_object('outcome', 'no_show')
    );

    update public.bookings
    set
      status = 'no_show',
      host_stay_confirmation = 'no_show',
      host_stay_confirmed_at = now(),
      host_stay_note = coalesce(nullif(v_clean_note, ''), 'Проживання не відбулося'),
      host_payment_status = case
        when host_payment_status = 'awaiting_onsite' then 'unconfirmed'
        else host_payment_status
      end,
      lifecycle_events = v_events,
      updated_at = now()
    where id = p_booking_id
    returning * into v_booking;

    delete from public.availability where booking_id = p_booking_id and status = 'booked';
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
grant execute on function public.submit_stay_confirmation_atomic(text, text, text, integer) to authenticated;

-- 6) Simplify run_stay_and_commission_automation:
--    * Admin / service_role only.
--    * Upcoming stay reminder 1 day before check-in (without asking for check-in clicks).
--    * On/after checkout date: moves confirmed/checked_in -> 'awaiting_stay_confirmation'
--      and notifies OWNER ONLY to confirm whether stay took place.
--    * NEVER escalates unanswered stays to 'needs_review'/dispute and NEVER auto-accrues commission.
--    * Preserves commission overdue status, host payment reminders & overdue booking restrictions.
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
  v_title text;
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

  -- 1) Simple upcoming stay reminder (1 day before check-in; no check-in confirmation required)
  for v_b in
    select b.*, coalesce(l.title, 'Об''єкт') as listing_title
    from public.bookings b
    left join public.listings l on l.id = b.listing_id
    where coalesce(b.is_test, false) = false
      and coalesce(b.is_demo, false) = false
      and b.status = 'confirmed'
      and b.check_in = v_ref + 1
  loop
    v_title := v_b.listing_title;

    insert into public.notifications (
      id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
    ) values (
      'ntf_' || replace(gen_random_uuid()::text, '-', ''),
      v_b.traveler_id, v_b.traveler_auth_uid, 'traveler', 'checkin_reminder',
      'Нагадування про заїзд (' || v_b.id || ')',
      'Завтра ваш заїзд у «' || v_title || '» (' || v_b.check_in || '). Усі деталі та оплату узгоджуйте напряму з власником.',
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
      'Завтра заїзд гостя в «' || v_title || '» (' || v_b.check_in || '). Після дати виїзду ви зможете підтвердити факт проживання.',
      'in_app', 'not_applicable', v_b.id, false,
      '/host/bookings?booking=' || v_b.id,
      'checkin_reminder:host:' || v_b.id,
      now()
    )
    on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
    get diagnostics v_inserted = row_count;
    v_checkin_reminders := v_checkin_reminders + v_inserted;
  end loop;

  -- 2) Post-checkout: move confirmed/checked_in stays to awaiting_stay_confirmation & notify OWNER only
  for v_b in
    select b.*, coalesce(l.title, 'Об''єкт') as listing_title
    from public.bookings b
    left join public.listings l on l.id = b.listing_id
    where coalesce(b.is_test, false) = false
      and coalesce(b.is_demo, false) = false
      and b.status in ('confirmed', 'checked_in')
      and b.check_out <= v_ref
  loop
    update public.bookings
    set
      status = 'awaiting_stay_confirmation',
      lifecycle_events = public.append_booking_lifecycle_event_json(
        lifecycle_events,
        'stay_confirmation_requested',
        'system',
        'system',
        'ROVVELA',
        'Настала дата виїзду — очікується підтвердження власника',
        jsonb_build_object('checkOut', v_b.check_out::text)
      ),
      updated_at = now()
    where id = v_b.id;

    v_stay_requested := v_stay_requested + 1;

    insert into public.notifications (
      id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
    ) values (
      'ntf_' || replace(gen_random_uuid()::text, '-', ''),
      v_b.host_id, v_b.host_auth_uid, 'host', 'stay_confirmation_request',
      'Підтвердіть підсумок проживання (' || v_b.id || ')',
      'Дата виїзду за бронюванням «' || v_b.listing_title || '» (' || v_b.check_out || ') настала. Позначте «Проживання відбулося» або «Проживання не відбулося».',
      'in_app', 'not_applicable', v_b.id, false,
      '/host/bookings?booking=' || v_b.id,
      'stay_confirmation_request:host:' || v_b.id,
      now()
    )
    on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
  end loop;

  -- 3) Owner reminder for stays still awaiting owner confirmation
  --    (NEVER auto-completes, NEVER auto-accrues commission, NEVER opens disputes)
  for v_b in
    select b.*, coalesce(l.title, 'Об''єкт') as listing_title
    from public.bookings b
    left join public.listings l on l.id = b.listing_id
    where coalesce(b.is_test, false) = false
      and coalesce(b.is_demo, false) = false
      and b.status = 'awaiting_stay_confirmation'
      and b.host_stay_confirmation = 'pending'
      and (b.check_out + v_window_days) <= v_ref
  loop
    insert into public.notifications (
      id, user_id, user_auth_uid, role, event, title, body, channel, email_status, booking_id, is_read, link, dedupe_key, created_at
    ) values (
      'ntf_' || replace(gen_random_uuid()::text, '-', ''),
      v_b.host_id, v_b.host_auth_uid, 'host', 'stay_confirmation_reminder',
      'Нагадування: підтвердіть проживання (' || v_b.id || ')',
      'Бронювання «' || v_b.listing_title || '» очікує вашого підтвердження: «Проживання відбулося» або «Проживання не відбулося».',
      'in_app', 'not_applicable', v_b.id, false,
      '/host/bookings?booking=' || v_b.id,
      'stay_confirmation_reminder:host:' || v_b.id,
      now()
    )
    on conflict (user_id, role, dedupe_key) where dedupe_key is not null do nothing;
    get diagnostics v_inserted = row_count;
    v_stay_reminders := v_stay_reminders + v_inserted;
  end loop;

  -- 4) Commission overdue status & deduplicated unpaid commission reminders (unchanged financial ledger)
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
