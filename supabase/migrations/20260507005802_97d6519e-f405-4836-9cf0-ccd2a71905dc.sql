
-- 1) Profiles: block self-escalation of sensitive fields via trigger
CREATE OR REPLACE FUNCTION public.prevent_sensitive_profile_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF current_setting('role') = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF OLD.kyc_status IS DISTINCT FROM NEW.kyc_status
     OR OLD.kyc_level IS DISTINCT FROM NEW.kyc_level
     OR OLD.two_factor_secret IS DISTINCT FROM NEW.two_factor_secret
     OR OLD.two_factor_enabled IS DISTINCT FROM NEW.two_factor_enabled
     OR OLD.backup_codes IS DISTINCT FROM NEW.backup_codes
     OR OLD.email_verified IS DISTINCT FROM NEW.email_verified
     OR OLD.email IS DISTINCT FROM NEW.email
     OR OLD.auth_method IS DISTINCT FROM NEW.auth_method
     OR OLD.trusted_devices IS DISTINCT FROM NEW.trusted_devices
  THEN
    RAISE EXCEPTION 'Direct modification of sensitive profile fields is not allowed';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_sensitive_profile_updates ON public.profiles;
CREATE TRIGGER trg_prevent_sensitive_profile_updates
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.prevent_sensitive_profile_updates();

-- 2) KYC verifications: remove user UPDATE access
DROP POLICY IF EXISTS "Users can update their own KYC verification" ON public.kyc_verifications;

-- 3) Compliance reports: remove user UPDATE access
DROP POLICY IF EXISTS "Users can update their own compliance reports" ON public.compliance_reports;

-- 4) whaile_fees: restrict insert to authenticated wallet owners
DROP POLICY IF EXISTS "Anyone can insert fees" ON public.whaile_fees;
CREATE POLICY "Authenticated owners can insert fees"
ON public.whaile_fees
FOR INSERT
TO authenticated
WITH CHECK (
  wallet_address IS NOT NULL
  AND length(wallet_address) > 30
  AND public.is_owner_wallet(wallet_address)
);

-- 5) Analytics: restrict insert to authenticated users
DROP POLICY IF EXISTS "Authenticated users can insert analytics" ON public.analytics;
CREATE POLICY "Authenticated users can insert analytics"
ON public.analytics
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- 6) login_attempts: scope policy to service_role role directly
DROP POLICY IF EXISTS "Service role can manage login attempts" ON public.login_attempts;
CREATE POLICY "Service role can manage login attempts"
ON public.login_attempts
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- 7) whatsapp_messages: scope user policies to authenticated only
DROP POLICY IF EXISTS "Users can view their own messages" ON public.whatsapp_messages;
CREATE POLICY "Users can view their own messages"
ON public.whatsapp_messages
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);
