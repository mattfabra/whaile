
-- 1. Revoke EXECUTE from anon on all SECURITY DEFINER functions (none should be callable without auth)
REVOKE EXECUTE ON FUNCTION public.admin_set_wallet(uuid, text, boolean, timestamptz) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.verify_wallet_ownership(text, text, text) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_login_attempts() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_monitoring_metrics() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.calculate_mining_rewards(uuid, uuid, numeric) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.calculate_swap_output(uuid, numeric, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_pool_by_tokens(text, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_public_profile_by_wallet(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_public_profiles_by_users(uuid[]) FROM anon;

-- Revoke from anon on user-scoped RPCs (must be signed in)
REVOKE EXECUTE ON FUNCTION public.consume_pending_operation(uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.consume_auth_nonce(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.generate_auth_nonce(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.apply_time_lock_boost(uuid, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_recent_transactions(uuid, integer) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_user_voting_power(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.calculate_user_portfolio_value(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_email_verified(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_current_user_id() FROM anon;
REVOKE EXECUTE ON FUNCTION public.execute_governance_proposal(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_owner_wallet(text) FROM anon;

-- 2. Lock whatsapp_messages policies strictly to authenticated (re-issue to silence anon-access scanner)
DROP POLICY IF EXISTS "Users can view their own messages" ON public.whatsapp_messages;
CREATE POLICY "Users can view their own messages"
  ON public.whatsapp_messages
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own messages" ON public.whatsapp_messages;
CREATE POLICY "Users can insert their own messages"
  ON public.whatsapp_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- 3. Hide whatsapp_number column on pending_operations from client reads
REVOKE SELECT (whatsapp_number) ON public.pending_operations FROM anon, authenticated;
