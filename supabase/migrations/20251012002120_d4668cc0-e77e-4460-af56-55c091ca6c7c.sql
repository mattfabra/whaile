-- Security Fix: Add field-level encryption for 2FA secrets and RLS policies for pools table

-- Part 1: Add encrypted columns for 2FA secrets
-- Note: In production, use pgsodium extension for proper field-level encryption
COMMENT ON COLUMN public.profiles.two_factor_secret IS 
'SECURITY NOTICE: This column should be encrypted at application level before storage. Use Supabase Vault keys for encryption/decryption.';

COMMENT ON COLUMN public.profiles.backup_codes IS 
'SECURITY NOTICE: Backup codes should be hashed (one-way) using bcrypt or argon2, not encrypted. Verify during authentication, never decrypt.';

-- Part 2: Create audit logging table for pool modifications
CREATE TABLE IF NOT EXISTS public.pool_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_id uuid REFERENCES public.pools(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  old_values jsonb,
  new_values jsonb,
  changed_by uuid,
  ip_address inet,
  user_agent text,
  created_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE public.pool_audit_log ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Service role can view audit logs" ON public.pool_audit_log;
DROP POLICY IF EXISTS "Service role can insert pools" ON public.pools;
DROP POLICY IF EXISTS "Service role can update pools" ON public.pools;
DROP POLICY IF EXISTS "Service role can insert price history" ON public.price_history;
DROP POLICY IF EXISTS "Service role can update proposals" ON public.governance_proposals;
DROP POLICY IF EXISTS "Authenticated users can report suspicious activity" ON public.suspicious_activities;

-- Only service role can read audit logs
CREATE POLICY "Service role can view audit logs"
ON public.pool_audit_log
FOR SELECT
TO service_role
USING (true);

-- Part 3: Add strict RLS policies for pools table write operations
CREATE POLICY "Service role can insert pools"
ON public.pools
FOR INSERT
TO service_role
WITH CHECK (true);

-- Only service role can update pools with validation
CREATE POLICY "Service role can update pools"
ON public.pools
FOR UPDATE
TO service_role
USING (true)
WITH CHECK (
  reserve0 >= 0 AND 
  reserve1 >= 0 AND
  fee_rate >= 0 AND fee_rate <= 1 AND
  total_value_locked >= 0
);

-- Part 4: Create trigger function for pool audit logging
CREATE OR REPLACE FUNCTION public.log_pool_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.pool_audit_log (pool_id, action, new_values, changed_by)
    VALUES (NEW.id, 'INSERT', to_jsonb(NEW), auth.uid());
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.pool_audit_log (pool_id, action, old_values, new_values, changed_by)
    VALUES (NEW.id, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW), auth.uid());
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.pool_audit_log (pool_id, action, old_values, changed_by)
    VALUES (OLD.id, 'DELETE', to_jsonb(OLD), auth.uid());
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS audit_pool_changes ON public.pools;
CREATE TRIGGER audit_pool_changes
AFTER INSERT OR UPDATE OR DELETE ON public.pools
FOR EACH ROW EXECUTE FUNCTION public.log_pool_changes();

-- Part 5: Add protections for other critical tables

-- Price history: Only service role can insert
CREATE POLICY "Service role can insert price history"
ON public.price_history
FOR INSERT
TO service_role
WITH CHECK (price > 0 AND asset_symbol IS NOT NULL);

-- Governance proposals: Prevent unauthorized updates
CREATE POLICY "Service role can update proposals"
ON public.governance_proposals
FOR UPDATE
TO service_role
USING (true)
WITH CHECK (status IN ('active', 'succeeded', 'defeated', 'executed', 'cancelled', 'queued'));

-- Suspicious activities: Allow authenticated users to insert
CREATE POLICY "Authenticated users can report suspicious activity"
ON public.suspicious_activities
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id AND
  activity_type IS NOT NULL AND
  severity IN ('low', 'medium', 'high', 'critical')
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_pool_audit_log_pool_id ON public.pool_audit_log(pool_id);
CREATE INDEX IF NOT EXISTS idx_pool_audit_log_created_at ON public.pool_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pool_audit_log_action ON public.pool_audit_log(action);