-- ============================================================================
-- ROVVELA — General Data Inventory, Backup & Safe Cleanup Script
-- ============================================================================
-- IMPORTANT:
--   1. Run STEP 1 (Read-Only Inventory) FIRST in Supabase SQL Editor.
--   2. Inspect the exact `auth.users.id` (UUID) and `public.profiles.id` (text)
--      for the TWO accounts you want to preserve:
--        - Admin account
--        - Active Host/Owner account
--   3. Run STEP 2 (Backup Snapshot) to archive all current rows into
--      `cleanup_backup_2026.*` before deleting anything.
--   4. Paste the TWO confirmed UUIDs into STEP 3 and run inside a transaction.
--      STEP 3 aborts automatically if either UUID is missing or invalid.
--   5. This script NEVER modifies schema, migrations, RPC functions, RLS
--      policies, platform_settings, or legal_document_versions.
-- ============================================================================

-- ============================================================================
-- STEP 1: READ-ONLY INVENTORY (Safe to run anytime)
-- ============================================================================

-- 1A. All accounts in auth.users joined with public.profiles, listings & bookings
SELECT
  au.id                                          AS auth_user_id,
  p.id                                           AS profile_id,
  coalesce(au.email, p.email)                    AS email,
  p.full_name,
  p.role,
  p.can_host,
  p.status,
  coalesce(p.is_demo, false)                     AS is_demo,
  au.raw_app_meta_data ->> 'provider'            AS auth_provider,
  au.created_at,
  au.last_sign_in_at,
  (SELECT count(*) FROM public.listings l
    WHERE l.host_id = p.id OR l.host_auth_uid = au.id)           AS listings_count,
  (SELECT count(*) FROM public.bookings b
    WHERE b.traveler_id = p.id OR b.host_id = p.id
       OR b.traveler_auth_uid = au.id OR b.host_auth_uid = au.id) AS bookings_count
FROM auth.users au
FULL OUTER JOIN public.profiles p ON p.auth_user_id = au.id
ORDER BY
  CASE WHEN p.role = 'admin' THEN 0 WHEN p.can_host OR p.role = 'host' THEN 1 ELSE 2 END,
  au.created_at NULLS LAST;

-- 1B. Row counts across all public tables
SELECT table_name, (xpath('/row/cnt/text()', xml_count))[1]::text::int AS row_count
FROM (
  SELECT
    t.table_name,
    query_to_xml(format('SELECT count(*) AS cnt FROM public.%I', t.table_name), false, true, '') AS xml_count
  FROM information_schema.tables t
  WHERE t.table_schema = 'public'
    AND t.table_type = 'BASE TABLE'
) sub
ORDER BY table_name;

-- 1C. Storage files inventory (listing photos & avatars)
SELECT bucket_id, count(*) AS files_count, coalesce(sum((metadata->>'size')::bigint), 0) AS total_bytes
FROM storage.objects
GROUP BY bucket_id
ORDER BY bucket_id;


-- ============================================================================
-- STEP 2: FULL BACKUP SNAPSHOT (Run BEFORE Step 3!)
-- ============================================================================
/*
CREATE SCHEMA IF NOT EXISTS cleanup_backup_2026;

CREATE TABLE IF NOT EXISTS cleanup_backup_2026.profiles_bak              AS TABLE public.profiles;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.listings_bak              AS TABLE public.listings;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.listing_photos_bak        AS TABLE public.listing_photos;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.listing_amenities_bak     AS TABLE public.listing_amenities;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.bookings_bak              AS TABLE public.bookings;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.availability_bak          AS TABLE public.availability;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.seasonal_prices_bak       AS TABLE public.seasonal_prices;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.favorites_bak             AS TABLE public.favorites;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.reviews_bak               AS TABLE public.reviews;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.notifications_bak         AS TABLE public.notifications;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.messages_bak              AS TABLE public.messages;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.payments_bak              AS TABLE public.payments;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.payment_transactions_bak  AS TABLE public.payment_transactions;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.owner_payouts_bak         AS TABLE public.owner_payouts;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.platform_commissions_bak  AS TABLE public.platform_commissions;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.commission_entries_bak    AS TABLE public.commission_entries;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.commission_payments_bak   AS TABLE public.commission_payments;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.support_requests_bak      AS TABLE public.support_requests;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.admin_logs_bak            AS TABLE public.admin_logs;
CREATE TABLE IF NOT EXISTS cleanup_backup_2026.user_legal_consents_bak   AS TABLE public.user_legal_consents;
*/


-- ============================================================================
-- STEP 3: SAFE FK-ORDERED CLEANUP (Uncomment ONLY after Step 1 & Step 2!)
-- Replace BOTH UUID placeholders with verified values from STEP 1A.
-- ============================================================================
/*
BEGIN;

DO $$
DECLARE
  -- REPLACE THESE TWO UUIDs WITH THE CONFIRMED auth_user_id VALUES FROM STEP 1A:
  v_admin_auth_uid uuid := '00000000-0000-0000-0000-000000000001';
  v_owner_auth_uid uuid := '00000000-0000-0000-0000-000000000002';

  v_keep_auth_uids uuid[];
  v_keep_profile_ids text[];
  v_admin_exists boolean;
  v_owner_exists boolean;
BEGIN
  -- 1. Hard safety checks: refuse to run with placeholder UUIDs
  IF v_admin_auth_uid::text LIKE '00000000-%' OR v_owner_auth_uid::text LIKE '00000000-%' THEN
    RAISE EXCEPTION 'ABORTED: Replace placeholder UUIDs with verified Admin & Owner auth_user_id values from STEP 1A.';
  END IF;

  SELECT EXISTS(SELECT 1 FROM auth.users WHERE id = v_admin_auth_uid) INTO v_admin_exists;
  SELECT EXISTS(SELECT 1 FROM auth.users WHERE id = v_owner_auth_uid) INTO v_owner_exists;
  IF NOT v_admin_exists THEN
    RAISE EXCEPTION 'ABORTED: Admin auth_user_id % not found in auth.users.', v_admin_auth_uid;
  END IF;
  IF NOT v_owner_exists THEN
    RAISE EXCEPTION 'ABORTED: Owner auth_user_id % not found in auth.users.', v_owner_auth_uid;
  END IF;

  v_keep_auth_uids := ARRAY[v_admin_auth_uid, v_owner_auth_uid];

  SELECT coalesce(array_agg(id), ARRAY[]::text[])
  INTO v_keep_profile_ids
  FROM public.profiles
  WHERE auth_user_id = ANY(v_keep_auth_uids);

  IF array_length(v_keep_profile_ids, 1) IS NULL OR array_length(v_keep_profile_ids, 1) < 2 THEN
    RAISE EXCEPTION 'ABORTED: Expected 2 matching profiles in public.profiles, found %.', coalesce(array_length(v_keep_profile_ids, 1), 0);
  END IF;

  -- 2. Delete operational & test/demo data in strict FK dependency order
  --    (commission_payments -> commission_entries -> payment_transactions -> payments ->
  --     owner_payouts -> availability -> reviews -> notifications -> messages -> favorites ->
  --     bookings -> listing_promotions -> advertising_campaigns -> platform_commissions ->
  --     seasonal_prices -> listing_amenities -> listing_photos -> listings)
  IF to_regclass('public.commission_payments') IS NOT NULL THEN
    DELETE FROM public.commission_payments;
  END IF;

  IF to_regclass('public.commission_entries') IS NOT NULL THEN
    DELETE FROM public.commission_entries;
  END IF;

  DELETE FROM public.payment_transactions;
  DELETE FROM public.payments;
  DELETE FROM public.owner_payouts;
  DELETE FROM public.availability;
  DELETE FROM public.reviews;
  DELETE FROM public.notifications;
  DELETE FROM public.messages;
  DELETE FROM public.favorites;
  DELETE FROM public.bookings;
  DELETE FROM public.listing_promotions;
  DELETE FROM public.advertising_campaigns;
  DELETE FROM public.platform_commissions;
  DELETE FROM public.seasonal_prices;
  DELETE FROM public.listing_amenities;
  DELETE FROM public.listing_photos;

  -- Remove all demo, test, draft, rejected, or non-preserved listings
  -- (If you also want to clear all test listings of the owner account, remove the host_id filter below)
  DELETE FROM public.listings
  WHERE coalesce(is_demo, false) = true
     OR coalesce(is_test, false) = true
     OR status IN ('draft', 'rejected', 'archived', 'demo')
     OR NOT (host_id = ANY(v_keep_profile_ids));

  -- Remove non-preserved user operational records
  DELETE FROM public.support_requests WHERE NOT (user_id = ANY(v_keep_profile_ids));
  DELETE FROM public.user_legal_consents WHERE NOT (user_id = ANY(v_keep_profile_ids));
  DELETE FROM public.admin_logs;

  -- Remove orphaned storage objects for non-preserved accounts
  DELETE FROM storage.objects
  WHERE bucket_id IN ('listing-photos', 'avatars')
    AND (owner IS NULL OR NOT (owner = ANY(v_keep_auth_uids)));

  -- Remove all non-preserved profiles & auth accounts
  DELETE FROM public.profiles
  WHERE NOT (id = ANY(v_keep_profile_ids));

  DELETE FROM auth.users
  WHERE NOT (id = ANY(v_keep_auth_uids));

  -- Ensure preserved admin & owner roles stay active and intact
  UPDATE public.profiles
  SET status = 'active', role = 'admin', can_host = true
  WHERE auth_user_id = v_admin_auth_uid;

  UPDATE public.profiles
  SET status = 'active', can_host = true
  WHERE auth_user_id = v_owner_auth_uid;
END $$;

-- Verify remaining accounts before COMMIT (change COMMIT to ROLLBACK for a dry run!)
SELECT id, auth_user_id, email, full_name, role, can_host, status
FROM public.profiles
ORDER BY role;

COMMIT;
*/
