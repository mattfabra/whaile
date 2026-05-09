
-- 1. Tighten profiles policies: restrict to authenticated role only
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- 2. Tighten analytics policies: authenticated only and exclude null user_id
DROP POLICY IF EXISTS "Users can view their own analytics" ON public.analytics;
DROP POLICY IF EXISTS "Authenticated users can insert analytics" ON public.analytics;

CREATE POLICY "Users can view their own analytics"
  ON public.analytics FOR SELECT TO authenticated
  USING (user_id IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Authenticated users can insert analytics"
  ON public.analytics FOR INSERT TO authenticated
  WITH CHECK (user_id IS NOT NULL AND user_id = auth.uid());

-- 3. Tighten conditional_orders policies: authenticated only, require user_id
DROP POLICY IF EXISTS "Users can view their own orders" ON public.conditional_orders;
DROP POLICY IF EXISTS "Users can update their own orders" ON public.conditional_orders;
DROP POLICY IF EXISTS "Users can insert their own orders" ON public.conditional_orders;

CREATE POLICY "Users can view their own orders"
  ON public.conditional_orders FOR SELECT TO authenticated
  USING (user_id IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can update their own orders"
  ON public.conditional_orders FOR UPDATE TO authenticated
  USING (user_id IS NOT NULL AND user_id = auth.uid())
  WITH CHECK (user_id IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can insert their own orders"
  ON public.conditional_orders FOR INSERT TO authenticated
  WITH CHECK (user_id IS NOT NULL AND user_id = auth.uid() AND is_owner_wallet(wallet_address));

-- 4. Remove redundant/misleading service_role policies on conversation tables
DROP POLICY IF EXISTS "Service role full access sessions" ON public.conversation_sessions;
DROP POLICY IF EXISTS "Service role full access messages" ON public.conversation_messages;

-- 5. Tighten pending_operations: ensure wallet belongs to caller
DROP POLICY IF EXISTS "Owners can insert pending operations" ON public.pending_operations;
CREATE POLICY "Owners can insert pending operations"
  ON public.pending_operations FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND is_owner_wallet(wallet_address));

-- 6. Restrict EXECUTE on internal SECURITY DEFINER helper functions from anon/authenticated.
-- These are called only from triggers, edge functions (service_role), or other RPCs.
REVOKE EXECUTE ON FUNCTION public.cleanup_old_login_attempts() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_monitoring_metrics() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_monitoring_alert_timestamp() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.log_pool_changes() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_set_wallet(uuid, text, boolean, timestamptz) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.calculate_mining_rewards(uuid, uuid, numeric) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.consume_auth_nonce(text) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_auth_nonce(uuid) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_sensitive_profile_updates() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_proposal_vote_counts() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_wallet_connection() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_wallet_field_modification() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.verify_wallet_ownership(text, text, text) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_email_verified(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.calculate_user_portfolio_value(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_recent_transactions(uuid, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_user_voting_power(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.execute_governance_proposal(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.apply_time_lock_boost(uuid, integer) FROM anon;
