-- Consentimento de mensagens WhatsApp + versão dos Termos no aceite
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS terms_version text,
ADD COLUMN IF NOT EXISTS whatsapp_messages_consent_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS whatsapp_messages_opted_out_at timestamp with time zone;

COMMENT ON COLUMN public.profiles.terms_version IS 'Versão dos Termos aceita no onboarding (ex.: 2026-12-04).';
COMMENT ON COLUMN public.profiles.whatsapp_messages_consent_at IS 'Quando o usuário autorizou mensagens no WhatsApp; null = sem consentimento.';
COMMENT ON COLUMN public.profiles.whatsapp_messages_opted_out_at IS 'Quando o usuário cancelou mensagens (ex.: respondeu parar).';

CREATE INDEX IF NOT EXISTS idx_profiles_whatsapp_messages_consent
ON public.profiles (whatsapp_messages_consent_at)
WHERE whatsapp_messages_consent_at IS NOT NULL
  AND whatsapp_messages_opted_out_at IS NULL;
