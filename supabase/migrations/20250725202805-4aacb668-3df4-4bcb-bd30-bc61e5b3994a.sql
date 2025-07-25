-- Add wallet authentication improvements to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS auth_method TEXT DEFAULT 'email',
ADD COLUMN IF NOT EXISTS last_wallet_connection TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS wallet_verified BOOLEAN DEFAULT false;

-- Create index for better wallet address lookups
CREATE INDEX IF NOT EXISTS idx_profiles_wallet_address ON public.profiles(wallet_address);
CREATE INDEX IF NOT EXISTS idx_profiles_auth_method ON public.profiles(auth_method);

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Users can view profiles by wallet address" ON public.profiles;

-- Create new policy for wallet-based authentication
CREATE POLICY "Users can view profiles by wallet address" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id OR wallet_address IS NOT NULL);

-- Create a function to verify wallet ownership
CREATE OR REPLACE FUNCTION public.verify_wallet_ownership(
  p_wallet_address TEXT,
  p_signature TEXT,
  p_message TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- This is a placeholder for wallet signature verification
  -- In a real implementation, you would verify the signature
  -- For now, we'll return true if all parameters are provided
  RETURN (p_wallet_address IS NOT NULL AND p_signature IS NOT NULL AND p_message IS NOT NULL);
END;
$$;

-- Create trigger to update last_wallet_connection
CREATE OR REPLACE FUNCTION public.update_wallet_connection()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.wallet_address IS NOT NULL AND (OLD.wallet_address IS NULL OR NEW.wallet_address != OLD.wallet_address) THEN
    NEW.last_wallet_connection = now();
    NEW.wallet_verified = true;
  END IF;
  RETURN NEW;
END;
$$;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS update_profiles_wallet_connection ON public.profiles;

CREATE TRIGGER update_profiles_wallet_connection
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_wallet_connection();