CREATE OR REPLACE FUNCTION public.disconnect_whatsapp()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_phone text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT p.whatsapp_number INTO v_phone
  FROM public.profiles p
  WHERE p.user_id = v_uid
  LIMIT 1;

  UPDATE public.profiles
  SET whatsapp_number = NULL, updated_at = now()
  WHERE user_id = v_uid;

  IF v_phone IS NOT NULL THEN
    UPDATE public.profiles
    SET whatsapp_number = NULL, updated_at = now()
    WHERE whatsapp_number = v_phone;
  END IF;

  RETURN v_phone;
END;
$$;

REVOKE ALL ON FUNCTION public.disconnect_whatsapp() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.disconnect_whatsapp() TO authenticated;