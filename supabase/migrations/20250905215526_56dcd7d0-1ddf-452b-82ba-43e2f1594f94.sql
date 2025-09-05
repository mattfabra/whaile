-- Security Fix 1: Lock down profiles exposure
-- Remove the permissive SELECT policy that allows viewing profiles by wallet address
DROP POLICY IF EXISTS "Users can view profiles by wallet address" ON public.profiles;

-- Security Fix 2: Prevent client-side wallet self-verification
-- Remove auto-true wallet_verified behavior from trigger
CREATE OR REPLACE FUNCTION public.update_wallet_connection()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  IF NEW.wallet_address IS NOT NULL AND (OLD.wallet_address IS NULL OR NEW.wallet_address != OLD.wallet_address) THEN
    NEW.last_wallet_connection = now();
    -- Remove auto-verification, this will be done server-side only
  END IF;
  RETURN NEW;
END;
$function$;

-- Add trigger to prevent client modification of sensitive wallet fields
CREATE OR REPLACE FUNCTION public.prevent_wallet_field_modification()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  -- Only allow service_role to modify wallet_address and wallet_verified
  IF current_setting('role') != 'service_role' THEN
    IF OLD.wallet_address IS DISTINCT FROM NEW.wallet_address OR 
       OLD.wallet_verified IS DISTINCT FROM NEW.wallet_verified THEN
      RAISE EXCEPTION 'Direct modification of wallet fields is not allowed';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- Apply the trigger
DROP TRIGGER IF EXISTS prevent_wallet_modification ON public.profiles;
CREATE TRIGGER prevent_wallet_modification
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_wallet_field_modification();

-- Create secure admin function for wallet updates
CREATE OR REPLACE FUNCTION public.admin_set_wallet(
  p_user_id uuid,
  p_wallet text,
  p_verified boolean,
  p_last_conn timestamptz DEFAULT now()
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  -- Validate inputs
  IF p_wallet IS NULL OR LENGTH(trim(p_wallet)) = 0 THEN
    RAISE EXCEPTION 'Wallet address cannot be empty';
  END IF;
  
  IF NOT p_wallet ~ '^0x[0-9a-fA-F]{40}$' THEN
    RAISE EXCEPTION 'Invalid wallet address format';
  END IF;
  
  -- Update the profile
  UPDATE public.profiles 
  SET 
    wallet_address = p_wallet,
    wallet_verified = p_verified,
    last_wallet_connection = p_last_conn,
    updated_at = now()
  WHERE user_id = p_user_id;
END;
$function$;

-- Restrict access to service role only
REVOKE EXECUTE ON FUNCTION public.admin_set_wallet FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_wallet TO service_role;