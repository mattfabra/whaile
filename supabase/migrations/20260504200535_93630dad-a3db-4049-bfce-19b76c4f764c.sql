
-- ============ auth_nonces ============
DROP POLICY IF EXISTS "Users can view their own nonces" ON public.auth_nonces;
CREATE POLICY "Users can view their own nonces"
ON public.auth_nonces FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- ============ Helper: ownership via profiles.wallet_address ============
CREATE OR REPLACE FUNCTION public.is_owner_wallet(p_wallet text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid()
      AND wallet_address IS NOT NULL
      AND lower(wallet_address) = lower(p_wallet)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_owner_wallet(text) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_owner_wallet(text) TO authenticated, service_role;

-- ============ borrow_positions ============
DROP POLICY IF EXISTS "Anyone can read borrow positions" ON public.borrow_positions;
DROP POLICY IF EXISTS "Anyone can insert borrow positions" ON public.borrow_positions;
CREATE POLICY "Owners can read borrow positions"
ON public.borrow_positions FOR SELECT TO authenticated
USING (public.is_owner_wallet(wallet_address));
CREATE POLICY "Owners can insert borrow positions"
ON public.borrow_positions FOR INSERT TO authenticated
WITH CHECK (public.is_owner_wallet(wallet_address));
CREATE POLICY "Owners can update borrow positions"
ON public.borrow_positions FOR UPDATE TO authenticated
USING (public.is_owner_wallet(wallet_address))
WITH CHECK (public.is_owner_wallet(wallet_address));
CREATE POLICY "Owners can delete borrow positions"
ON public.borrow_positions FOR DELETE TO authenticated
USING (public.is_owner_wallet(wallet_address));

-- ============ rwa_investments ============
DROP POLICY IF EXISTS "Anyone can read rwa investments" ON public.rwa_investments;
DROP POLICY IF EXISTS "Anyone can insert rwa investments" ON public.rwa_investments;
CREATE POLICY "Owners can read rwa investments"
ON public.rwa_investments FOR SELECT TO authenticated
USING (public.is_owner_wallet(wallet_address));
CREATE POLICY "Owners can insert rwa investments"
ON public.rwa_investments FOR INSERT TO authenticated
WITH CHECK (public.is_owner_wallet(wallet_address));

-- ============ staking_deposits ============
DROP POLICY IF EXISTS "Anyone can read own staking deposits" ON public.staking_deposits;
DROP POLICY IF EXISTS "Anyone can insert staking deposits" ON public.staking_deposits;
CREATE POLICY "Owners can read staking deposits"
ON public.staking_deposits FOR SELECT TO authenticated
USING (public.is_owner_wallet(wallet_address));
CREATE POLICY "Owners can insert staking deposits"
ON public.staking_deposits FOR INSERT TO authenticated
WITH CHECK (public.is_owner_wallet(wallet_address));

-- ============ staking_positions ============
DROP POLICY IF EXISTS "Anyone can read staking positions" ON public.staking_positions;
DROP POLICY IF EXISTS "Anyone can insert staking positions" ON public.staking_positions;
DROP POLICY IF EXISTS "Anyone can update staking positions" ON public.staking_positions;
CREATE POLICY "Owners can read staking positions"
ON public.staking_positions FOR SELECT TO authenticated
USING (public.is_owner_wallet(wallet_address));
CREATE POLICY "Owners can insert staking positions"
ON public.staking_positions FOR INSERT TO authenticated
WITH CHECK (public.is_owner_wallet(wallet_address));
CREATE POLICY "Owners can update staking positions"
ON public.staking_positions FOR UPDATE TO authenticated
USING (public.is_owner_wallet(wallet_address))
WITH CHECK (public.is_owner_wallet(wallet_address));

-- ============ farming_deposits ============
DROP POLICY IF EXISTS "Anyone can read farming deposits" ON public.farming_deposits;
DROP POLICY IF EXISTS "Anyone can insert farming deposits" ON public.farming_deposits;
DROP POLICY IF EXISTS "Anyone can update own farming deposits" ON public.farming_deposits;
DROP POLICY IF EXISTS "Anyone can delete own farming deposits" ON public.farming_deposits;
CREATE POLICY "Owners can read farming deposits"
ON public.farming_deposits FOR SELECT TO authenticated
USING (public.is_owner_wallet(wallet_address));
CREATE POLICY "Owners can insert farming deposits"
ON public.farming_deposits FOR INSERT TO authenticated
WITH CHECK (public.is_owner_wallet(wallet_address));
CREATE POLICY "Owners can update farming deposits"
ON public.farming_deposits FOR UPDATE TO authenticated
USING (public.is_owner_wallet(wallet_address))
WITH CHECK (public.is_owner_wallet(wallet_address));
CREATE POLICY "Owners can delete farming deposits"
ON public.farming_deposits FOR DELETE TO authenticated
USING (public.is_owner_wallet(wallet_address));

-- ============ pending_operations ============
DROP POLICY IF EXISTS "Anyone can view pending operations by id" ON public.pending_operations;
DROP POLICY IF EXISTS "Authenticated users can update their own operations" ON public.pending_operations;
DROP POLICY IF EXISTS "Authenticated users can insert pending operations" ON public.pending_operations;
CREATE POLICY "Owners can view pending operations"
ON public.pending_operations FOR SELECT TO authenticated
USING (user_id = auth.uid());
CREATE POLICY "Owners can insert pending operations"
ON public.pending_operations FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());
CREATE POLICY "Owners can update pending operations"
ON public.pending_operations FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ============ monitoring_alerts / monitoring_metrics ============
DROP POLICY IF EXISTS "Authenticated users can view alerts" ON public.monitoring_alerts;
DROP POLICY IF EXISTS "Authenticated users can view metrics" ON public.monitoring_metrics;

-- ============ mining_boosts ============
DROP POLICY IF EXISTS "Service role can manage boosts" ON public.mining_boosts;
CREATE POLICY "Service role can manage boosts"
ON public.mining_boosts FOR ALL TO service_role
USING (true) WITH CHECK (true);

-- ============ whatsapp_messages: scope to authenticated ============
DROP POLICY IF EXISTS "Users can view their own messages" ON public.whatsapp_messages;
DROP POLICY IF EXISTS "Users can insert their own messages" ON public.whatsapp_messages;
CREATE POLICY "Users can view their own messages"
ON public.whatsapp_messages FOR SELECT TO authenticated
USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own messages"
ON public.whatsapp_messages FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

-- ============ suspicious_activities: remove from realtime ============
ALTER PUBLICATION supabase_realtime DROP TABLE public.suspicious_activities;
