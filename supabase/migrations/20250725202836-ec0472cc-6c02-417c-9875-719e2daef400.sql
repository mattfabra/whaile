-- Fix security warnings for function search paths
CREATE OR REPLACE FUNCTION public.verify_wallet_ownership(
  p_wallet_address TEXT,
  p_signature TEXT,
  p_message TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- This is a placeholder for wallet signature verification
  -- In a real implementation, you would verify the signature
  -- For now, we'll return true if all parameters are provided
  RETURN (p_wallet_address IS NOT NULL AND p_signature IS NOT NULL AND p_message IS NOT NULL);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_wallet_connection()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.wallet_address IS NOT NULL AND (OLD.wallet_address IS NULL OR NEW.wallet_address != OLD.wallet_address) THEN
    NEW.last_wallet_connection = now();
    NEW.wallet_verified = true;
  END IF;
  RETURN NEW;
END;
$$;