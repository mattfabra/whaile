-- Remove public exposure of profiles via wallet_address
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view profiles by wallet address" ON public.profiles;

-- Index to speed up wallet lookups (idempotent)
CREATE INDEX IF NOT EXISTS idx_profiles_wallet_address ON public.profiles (wallet_address);

-- Public-safe function to fetch minimal profile by wallet address
CREATE OR REPLACE FUNCTION public.get_public_profile_by_wallet(p_wallet_address text)
RETURNS TABLE (
  user_id uuid,
  wallet_address text,
  display_name text,
  avatar_url text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT user_id, wallet_address, display_name, avatar_url
  FROM public.profiles
  WHERE wallet_address = p_wallet_address AND (is_active IS TRUE OR is_active IS NULL);
$$;

GRANT EXECUTE ON FUNCTION public.get_public_profile_by_wallet(text) TO anon, authenticated;

-- Public-safe bulk function to fetch minimal profiles by user ids
CREATE OR REPLACE FUNCTION public.get_public_profiles_by_users(p_user_ids uuid[])
RETURNS TABLE (
  user_id uuid,
  wallet_address text,
  display_name text,
  avatar_url text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT user_id, wallet_address, display_name, avatar_url
  FROM public.profiles
  WHERE user_id = ANY(p_user_ids) AND (is_active IS TRUE OR is_active IS NULL);
$$;

GRANT EXECUTE ON FUNCTION public.get_public_profiles_by_users(uuid[]) TO anon, authenticated;