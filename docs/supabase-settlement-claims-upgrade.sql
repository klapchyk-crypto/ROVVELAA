-- ============================================================================
-- ROVVELA — Dedicated Host-Platform Commission Settlement Claims Table (v1)
-- ============================================================================
-- Run this idempotent script once in Supabase Dashboard -> SQL Editor.
-- Once applied, ROVVELA automatically switches from the fallback channel to
-- this dedicated table with zero downtime, strict RLS, and DB-level duplicate
-- payment protection.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.commission_settlement_claims (
  id                  TEXT PRIMARY KEY,
  commission_entry_id TEXT NOT NULL REFERENCES public.commission_entries(id) ON DELETE CASCADE,
  booking_id          TEXT NOT NULL,
  host_id             TEXT NOT NULL,
  host_uid            UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  host_name           TEXT NOT NULL DEFAULT '',
  amount              NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  currency            TEXT NOT NULL DEFAULT 'UAH' CHECK (currency IN ('UAH', 'USD', 'EUR')),
  method              TEXT NOT NULL DEFAULT 'bank_transfer' CHECK (method IN ('bank_transfer', 'card_transfer', 'hosted_link')),
  payment_date        DATE NOT NULL DEFAULT CURRENT_DATE,
  reference           TEXT NOT NULL CHECK (char_length(trim(reference)) >= 3),
  note                TEXT NOT NULL DEFAULT '',
  status              TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'approved', 'rejected')),
  submitted_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at         TIMESTAMPTZ,
  reviewed_by         TEXT,
  rejection_reason    TEXT,
  payment_id          TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.commission_settlement_claims
  DROP CONSTRAINT IF EXISTS commission_settlement_claims_method_check;
ALTER TABLE public.commission_settlement_claims
  ADD CONSTRAINT commission_settlement_claims_method_check
  CHECK (method IN ('bank_transfer', 'card_transfer', 'hosted_link'));

-- Indexes for fast Host & Admin queries
CREATE INDEX IF NOT EXISTS idx_settlement_claims_host_id
  ON public.commission_settlement_claims (host_id, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_settlement_claims_status
  ON public.commission_settlement_claims (status, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_settlement_claims_entry_id
  ON public.commission_settlement_claims (commission_entry_id);

-- DB-level duplicate protection: prevent submitting the same bank reference twice
-- for the same commission entry while pending or already approved.
CREATE UNIQUE INDEX IF NOT EXISTS uq_settlement_claims_entry_ref_active
  ON public.commission_settlement_claims (commission_entry_id, lower(trim(reference)))
  WHERE status IN ('pending_review', 'approved');

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.touch_settlement_claims_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_settlement_claims_updated_at ON public.commission_settlement_claims;
CREATE TRIGGER trg_settlement_claims_updated_at
  BEFORE UPDATE ON public.commission_settlement_claims
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_settlement_claims_updated_at();

-- Enable strict Row Level Security
ALTER TABLE public.commission_settlement_claims ENABLE ROW LEVEL SECURITY;

-- Hosts can read only their own settlement claims; admins can read all
DROP POLICY IF EXISTS settlement_claims_select_own_or_admin ON public.commission_settlement_claims;
CREATE POLICY settlement_claims_select_own_or_admin
  ON public.commission_settlement_claims
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR host_uid = auth.uid()
    OR host_id = public.current_profile_id()
  );

-- Hosts can submit new pending_review claims only for their own commission entries
DROP POLICY IF EXISTS settlement_claims_insert_host_own ON public.commission_settlement_claims;
CREATE POLICY settlement_claims_insert_host_own
  ON public.commission_settlement_claims
  FOR INSERT
  TO authenticated
  WITH CHECK (
    status = 'pending_review'
    AND (
      public.is_admin()
      OR (
        (host_uid = auth.uid() OR host_id = public.current_profile_id())
        AND EXISTS (
          SELECT 1
          FROM public.commission_entries ce
          WHERE ce.id = commission_entry_id
            AND (ce.host_auth_uid = auth.uid() OR ce.host_id = public.current_profile_id())
        )
      )
    )
  );

-- Only verified admins can approve or reject settlement claims
DROP POLICY IF EXISTS settlement_claims_update_admin_only ON public.commission_settlement_claims;
CREATE POLICY settlement_claims_update_admin_only
  ON public.commission_settlement_claims
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Grants for authenticated role (RLS governs row access)
GRANT SELECT, INSERT, UPDATE ON public.commission_settlement_claims TO authenticated;

-- Enable Realtime updates if publication exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'commission_settlement_claims'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.commission_settlement_claims;
  END IF;
END $$;

-- Refresh PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';

-- Verification check
SELECT
  to_regclass('public.commission_settlement_claims') IS NOT NULL AS table_ready,
  (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'commission_settlement_claims') AS rls_policies_count;
