-- Conectar WhatsApp passa a valer como opt-in dos avisos do banker.
-- Quem já tem número e não pediu "parar" recebe consentimento retroativo.
UPDATE public.profiles
SET whatsapp_messages_consent_at = COALESCE(whatsapp_messages_consent_at, now())
WHERE whatsapp_number IS NOT NULL
  AND whatsapp_messages_opted_out_at IS NULL
  AND whatsapp_messages_consent_at IS NULL;

COMMENT ON COLUMN public.profiles.whatsapp_messages_consent_at IS
  'Quando o usuário autorizou mensagens no WhatsApp (conexão do número ou aceite nos Termos); null só se nunca conectou/aceitou. Opt-out fica em whatsapp_messages_opted_out_at.';
