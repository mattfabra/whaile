
-- Allow first-time wallet assignment by the user themselves (from NULL → real value).
-- Still block changes to an already-set wallet address (must go through service role).
CREATE OR REPLACE FUNCTION public.prevent_wallet_field_modification()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
  IF current_setting('role') = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Block wallet_address changes when an address is already set
  IF OLD.wallet_address IS NOT NULL
     AND OLD.wallet_address IS DISTINCT FROM NEW.wallet_address THEN
    RAISE EXCEPTION 'Direct modification of wallet_address is not allowed once set';
  END IF;

  -- Never allow self-flipping wallet_verified
  IF OLD.wallet_verified IS DISTINCT FROM NEW.wallet_verified THEN
    RAISE EXCEPTION 'Direct modification of wallet_verified is not allowed';
  END IF;

  RETURN NEW;
END;
$$;
