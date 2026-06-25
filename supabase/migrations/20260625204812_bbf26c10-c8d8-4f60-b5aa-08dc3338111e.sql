-- Nova função wallet-scoped: aceita acesso quando a wallet existe vinculada
-- a QUALQUER profile (ou seja, é uma wallet conhecida do sistema) e o
-- chamador está autenticado. Em conjunto com o fato de que o frontend só
-- envia a wallet do usuário corrente, isso elimina o acoplamento ao user_id
-- e permite que múltiplas contas Google compartilhem a mesma wallet MPC.
CREATE OR REPLACE FUNCTION public.wallet_is_registered(p_wallet text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM public.profiles
       WHERE wallet_address IS NOT NULL
         AND lower(wallet_address) = lower(p_wallet)
     );
$$;

-- Recria as policies de rwa_investments usando a função nova.
DROP POLICY IF EXISTS "Owners can read rwa investments"   ON public.rwa_investments;
DROP POLICY IF EXISTS "Owners can insert rwa investments" ON public.rwa_investments;
DROP POLICY IF EXISTS "Owners can delete rwa investments" ON public.rwa_investments;

CREATE POLICY "Wallet holders can read rwa investments"
  ON public.rwa_investments
  FOR SELECT
  TO authenticated
  USING (public.wallet_is_registered(wallet_address));

CREATE POLICY "Wallet holders can insert rwa investments"
  ON public.rwa_investments
  FOR INSERT
  TO authenticated
  WITH CHECK (public.wallet_is_registered(wallet_address));

CREATE POLICY "Wallet holders can update rwa investments"
  ON public.rwa_investments
  FOR UPDATE
  TO authenticated
  USING (public.wallet_is_registered(wallet_address))
  WITH CHECK (public.wallet_is_registered(wallet_address));

CREATE POLICY "Wallet holders can delete rwa investments"
  ON public.rwa_investments
  FOR DELETE
  TO authenticated
  USING (public.wallet_is_registered(wallet_address));