-- 1) Base de custo e data de início das posições, ligadas à carteira (não ao dispositivo)
CREATE TABLE IF NOT EXISTS public.wallet_position_basis (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  wallet_address TEXT NOT NULL,
  asset_key TEXT NOT NULL,
  invested_brl NUMERIC,
  first_seen_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (wallet_address, asset_key)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.wallet_position_basis TO authenticated;
GRANT ALL ON public.wallet_position_basis TO service_role;

ALTER TABLE public.wallet_position_basis ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.owns_wallet(_wallet TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid()
      AND p.wallet_address IS NOT NULL
      AND lower(p.wallet_address) = lower(_wallet)
  );
$$;

CREATE POLICY "Owner can manage its wallet basis"
ON public.wallet_position_basis
FOR ALL
TO authenticated
USING (public.owns_wallet(wallet_address))
WITH CHECK (public.owns_wallet(wallet_address));

CREATE TRIGGER wallet_position_basis_updated_at
BEFORE UPDATE ON public.wallet_position_basis
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2) Recuperar a identidade (nome, avatar, WhatsApp) ao entrar em outro dispositivo
CREATE OR REPLACE FUNCTION public.claim_identity(_email TEXT, _wallet TEXT)
RETURNS TABLE (
  display_name TEXT,
  username TEXT,
  avatar_url TEXT,
  whatsapp_number TEXT,
  preferences JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  src public.profiles%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;

  SELECT * INTO src
  FROM public.profiles p
  WHERE p.user_id <> auth.uid()
    AND p.display_name IS NOT NULL
    AND (
      (_email IS NOT NULL AND p.email IS NOT NULL AND lower(p.email) = lower(_email))
      OR (_wallet IS NOT NULL AND p.wallet_address IS NOT NULL AND lower(p.wallet_address) = lower(_wallet))
    )
  ORDER BY p.updated_at DESC NULLS LAST
  LIMIT 1;

  IF src.id IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.profiles t
  SET display_name = COALESCE(t.display_name, src.display_name),
      username = COALESCE(t.username, src.username),
      avatar_url = COALESCE(t.avatar_url, src.avatar_url),
      whatsapp_number = COALESCE(t.whatsapp_number, src.whatsapp_number),
      email = COALESCE(t.email, src.email),
      preferences = COALESCE(t.preferences, '{}'::jsonb) || COALESCE(src.preferences, '{}'::jsonb),
      updated_at = now()
  WHERE t.user_id = auth.uid();

  RETURN QUERY
  SELECT p.display_name, p.username, p.avatar_url, p.whatsapp_number, p.preferences
  FROM public.profiles p
  WHERE p.user_id = auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION public.claim_identity(TEXT, TEXT) TO authenticated;