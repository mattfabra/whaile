-- Harden verify_wallet_ownership to avoid always-true behavior
CREATE OR REPLACE FUNCTION public.verify_wallet_ownership(p_wallet_address text, p_signature text, p_message text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF p_wallet_address IS NULL OR p_signature IS NULL OR p_message IS NULL THEN
    RETURN false;
  END IF;
  IF LENGTH(p_signature) < 130 OR NOT p_signature ~ '^0x[0-9a-fA-F]+' THEN
    RETURN false;
  END IF;
  IF POSITION(LOWER(p_wallet_address) IN LOWER(p_message)) = 0 THEN
    RETURN false;
  END IF;
  RETURN true;
END;
$function$;