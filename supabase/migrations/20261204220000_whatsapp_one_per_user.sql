-- One WhatsApp number per user: keep a single owner per digit string, then
-- enforce uniqueness on the normalized digits (ignore punctuation).

WITH ranked AS (
  SELECT
    ctid,
    row_number() OVER (
      PARTITION BY regexp_replace(coalesce(whatsapp_number, ''), '\D', '', 'g')
      ORDER BY
        (wallet_address IS NOT NULL) DESC,
        (whatsapp_messages_consent_at IS NOT NULL) DESC,
        updated_at DESC NULLS LAST,
        created_at DESC NULLS LAST
    ) AS rn
  FROM public.profiles
  WHERE whatsapp_number IS NOT NULL
    AND regexp_replace(whatsapp_number, '\D', '', 'g') <> ''
)
UPDATE public.profiles p
SET whatsapp_number = NULL,
    updated_at = now()
FROM ranked r
WHERE p.ctid = r.ctid
  AND r.rn > 1;

UPDATE public.profiles
SET whatsapp_number = regexp_replace(whatsapp_number, '\D', '', 'g'),
    updated_at = now()
WHERE whatsapp_number IS NOT NULL
  AND whatsapp_number ~ '\D';

CREATE UNIQUE INDEX IF NOT EXISTS profiles_whatsapp_number_digits_uidx
  ON public.profiles (regexp_replace(whatsapp_number, '\D', '', 'g'))
  WHERE whatsapp_number IS NOT NULL
    AND regexp_replace(whatsapp_number, '\D', '', 'g') <> '';

-- Atomic claim: only the signed-in user; refuses if another profile holds the digits.
CREATE OR REPLACE FUNCTION public.claim_whatsapp_number(_phone text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_phone text;
  v_taken boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  v_phone := regexp_replace(coalesce(_phone, ''), '\D', '', 'g');
  IF length(v_phone) < 10 THEN
    RAISE EXCEPTION 'invalid_phone';
  END IF;
  IF left(v_phone, 2) <> '55' THEN
    v_phone := '55' || v_phone;
  END IF;
  IF length(v_phone) < 12 OR length(v_phone) > 13 THEN
    RAISE EXCEPTION 'invalid_phone';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.user_id <> v_uid
      AND p.whatsapp_number IS NOT NULL
      AND regexp_replace(p.whatsapp_number, '\D', '', 'g') = v_phone
  ) INTO v_taken;

  IF v_taken THEN
    RAISE EXCEPTION 'whatsapp_taken';
  END IF;

  UPDATE public.profiles
  SET whatsapp_number = v_phone,
      updated_at = now()
  WHERE user_id = v_uid;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'profile_missing';
  END IF;

  RETURN v_phone;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_whatsapp_number(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_whatsapp_number(text) TO authenticated;
