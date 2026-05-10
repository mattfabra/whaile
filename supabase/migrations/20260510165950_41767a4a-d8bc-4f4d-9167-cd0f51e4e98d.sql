
-- 1) Create dedicated table for 2FA secrets (service-role only)
CREATE TABLE IF NOT EXISTS public.user_2fa_secrets (
  user_id UUID PRIMARY KEY,
  two_factor_secret TEXT,
  backup_codes TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_2fa_secrets ENABLE ROW LEVEL SECURITY;

-- No policies for authenticated/anon = no client access at all.
-- service_role bypasses RLS by default, so the edge function still works.

-- 2) Migrate any existing 2FA data from profiles
INSERT INTO public.user_2fa_secrets (user_id, two_factor_secret, backup_codes)
SELECT user_id, two_factor_secret, backup_codes
FROM public.profiles
WHERE two_factor_secret IS NOT NULL OR backup_codes IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

-- 3) Drop sensitive columns from profiles
ALTER TABLE public.profiles DROP COLUMN IF EXISTS two_factor_secret;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS backup_codes;

-- 4) Restrict suspicious_activities SELECT policy to authenticated role only
DROP POLICY IF EXISTS "Users can view their own suspicious activities" ON public.suspicious_activities;
CREATE POLICY "Users can view their own suspicious activities"
  ON public.suspicious_activities
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- 5) whatsapp_messages: policies are already TO authenticated; ensure NULL user_id rows are filtered
DROP POLICY IF EXISTS "Users can view their own messages" ON public.whatsapp_messages;
CREATE POLICY "Users can view their own messages"
  ON public.whatsapp_messages
  FOR SELECT
  TO authenticated
  USING (user_id IS NOT NULL AND auth.uid() = user_id);
