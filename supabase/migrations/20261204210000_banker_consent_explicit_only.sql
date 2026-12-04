-- Avisos do banker só com consentimento explícito (Termos / pedido no chat).
-- 1) Remove consentimento automático de quem nunca aceitou os Termos.
UPDATE public.profiles
SET whatsapp_messages_consent_at = NULL
WHERE whatsapp_messages_consent_at IS NOT NULL
  AND (
    terms_accepted_at IS NULL
    OR COALESCE(terms_version, '') = ''
  );

-- 2) Quem recebeu o blast proativo recente (sem opt-in real) não recebe mais
-- até consentir de novo. Aceitar o checkbox nos Termos zera opted_out_at.
UPDATE public.profiles p
SET whatsapp_messages_opted_out_at = COALESCE(p.whatsapp_messages_opted_out_at, now()),
    whatsapp_messages_consent_at = NULL
WHERE p.whatsapp_number IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.banker_proactive_sends s
    WHERE s.sent_at > now() - interval '2 days'
      AND (
        s.phone = regexp_replace(coalesce(p.whatsapp_number, ''), '\D', '', 'g')
        OR s.phone = p.whatsapp_number
      )
  );

COMMENT ON COLUMN public.profiles.whatsapp_messages_consent_at IS
  'Consentimento explícito para avisos WhatsApp (Termos ou pedido no chat). Conectar o número sozinho não preenche este campo.';
