-- Enable pgcrypto extension for secure random generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Update generate_auth_nonce function with fallback mechanism
CREATE OR REPLACE FUNCTION public.generate_auth_nonce(p_user_id uuid DEFAULT NULL::uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  new_nonce text;
BEGIN
  -- Try pgcrypto first (preferred method)
  BEGIN
    new_nonce := encode(gen_random_bytes(32), 'hex');
  EXCEPTION
    WHEN undefined_function THEN
      -- Fallback: use md5 hash of random() + timestamp
      new_nonce := md5(random()::text || clock_timestamp()::text);
  END;
  
  -- Clean up expired nonces
  DELETE FROM public.auth_nonces 
  WHERE expires_at < now();
  
  -- Insert new nonce
  INSERT INTO public.auth_nonces (nonce, user_id, expires_at)
  VALUES (new_nonce, p_user_id, now() + interval '5 minutes');
  
  RETURN new_nonce;
END;
$function$;