CREATE TABLE public.whatsapp_onboarding_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  token text NOT NULL UNIQUE,
  display_name text,
  step text NOT NULL DEFAULT 'awaiting_name',
  status text NOT NULL DEFAULT 'pending',
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days')
);

CREATE INDEX idx_wa_onboarding_phone ON public.whatsapp_onboarding_sessions (phone);
CREATE INDEX idx_wa_onboarding_status ON public.whatsapp_onboarding_sessions (status);

GRANT ALL ON public.whatsapp_onboarding_sessions TO service_role;

ALTER TABLE public.whatsapp_onboarding_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role manages whatsapp onboarding sessions"
ON public.whatsapp_onboarding_sessions FOR ALL
TO service_role
USING (true) WITH CHECK (true);