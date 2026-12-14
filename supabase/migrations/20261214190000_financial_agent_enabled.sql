-- Preferência do agente (whaile) sincronizada app ↔ WhatsApp proativo.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS financial_agent_enabled boolean NOT NULL DEFAULT true;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS financial_agent_enabled_at timestamptz NULL;

COMMENT ON COLUMN public.profiles.financial_agent_enabled IS
  'Quando true, avisos proativos da whaile podem ir ao app e ao WhatsApp (ainda exige consentimento WA).';
COMMENT ON COLUMN public.profiles.financial_agent_enabled_at IS
  'Última vez que o usuário alterou financial_agent_enabled.';

CREATE INDEX IF NOT EXISTS idx_profiles_financial_agent_enabled
  ON public.profiles (financial_agent_enabled)
  WHERE financial_agent_enabled = true;
