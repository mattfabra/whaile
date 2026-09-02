CREATE POLICY "Wallet owner can update alfred snapshot"
ON public.alfred_snapshots
FOR UPDATE
TO authenticated
USING (public.owns_wallet(wallet_address))
WITH CHECK (public.owns_wallet(wallet_address));

CREATE POLICY "Wallet owner can read alfred snapshot"
ON public.alfred_snapshots
FOR SELECT
TO authenticated
USING (public.owns_wallet(wallet_address));