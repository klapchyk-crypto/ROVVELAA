-- ============================================================================
-- Migration 0021: Add 'hostel' accommodation category to public.listings
-- Safe, atomic, idempotent update of ONLY the allowed-values CHECK constraint
-- for public.listings.category.
-- Leaves all other CHECK constraints (including any extra business checks on
-- category, as well as status, guests, sleeps, bedrooms, beds, bathrooms,
-- price, currency, included_guests, extra_guest_fee, min_nights, deposit,
-- cancellation, paused_by, commission_override_pct) and all rows intact.
-- ============================================================================

do $$
declare
  v_constraint record;
begin
  -- 1. Drop the standard allowed-values constraint by exact name
  alter table public.listings
    drop constraint if exists listings_category_check;

  -- 2. Drop any renamed legacy allowed-values CHECK on public.listings.category
  --    without ever touching other columns or extra business CHECK constraints
  for v_constraint in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    join pg_attribute att
      on att.attrelid = rel.oid
     and att.attname = 'category'
     and not att.attisdropped
    where nsp.nspname = 'public'
      and rel.relname = 'listings'
      and con.contype = 'c'
      and con.conkey = array[att.attnum]
      and pg_get_constraintdef(con.oid) ilike '%apartment%'
      and pg_get_constraintdef(con.oid) ilike '%rvpark%'
  loop
    execute format('alter table public.listings drop constraint if exists %I', v_constraint.conname);
  end loop;

  -- 3. Create the updated allowed-values CHECK constraint including 'hostel'
  alter table public.listings
    add constraint listings_category_check
    check (
      category in (
        'apartment', 'house', 'cottage', 'guesthouse', 'hostel', 'glamping',
        'camping', 'tent', 'motorhome', 'caravan', 'rvpark'
      )
    );
end;
$$;
