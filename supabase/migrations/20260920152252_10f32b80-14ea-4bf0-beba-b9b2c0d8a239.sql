CREATE OR REPLACE FUNCTION public.link_active_wallet(_wallet text, _source text DEFAULT 'external')
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL OR _wallet IS NULL OR length(trim(_wallet)) = 0 THEN
    RETURN false;
  END IF;

  INSERT INTO public.user_wallets (user_id, wallet_address, source)
  VALUES (_uid, _wallet, coalesce(_source, 'external'))
  ON CONFLICT (wallet_address)
  DO UPDATE SET user_id = _uid, source = coalesce(EXCLUDED.source, public.user_wallets.source);

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.link_active_wallet(text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.link_active_wallet(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_active_wallet(text, text) TO service_role;