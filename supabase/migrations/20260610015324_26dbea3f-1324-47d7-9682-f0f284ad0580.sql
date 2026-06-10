
-- ===== 1) SECURITY DEFINER function permission hardening =====
-- Strategy: revoke from PUBLIC on every public SECURITY DEFINER function,
-- then grant EXECUTE only to the minimum role(s) required.

-- Admin / system-only
REVOKE ALL ON FUNCTION public.admin_set_wallet(uuid, text, boolean, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_wallet(uuid, text, boolean, timestamptz) TO service_role;

REVOKE ALL ON FUNCTION public.cleanup_old_login_attempts() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_old_login_attempts() TO service_role;

REVOKE ALL ON FUNCTION public.cleanup_old_monitoring_metrics() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_old_monitoring_metrics() TO service_role;

-- Authenticated-only (user-scoped business logic)
REVOKE ALL ON FUNCTION public.apply_time_lock_boost(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_time_lock_boost(uuid, integer) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.calculate_mining_rewards(uuid, uuid, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.calculate_mining_rewards(uuid, uuid, numeric) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.calculate_swap_output(uuid, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.calculate_swap_output(uuid, numeric, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.calculate_user_portfolio_value(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.calculate_user_portfolio_value(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.execute_governance_proposal(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.execute_governance_proposal(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_pool_by_tokens(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_pool_by_tokens(text, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_recent_transactions(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_recent_transactions(uuid, integer) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_user_voting_power(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_voting_power(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_email_verified(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_email_verified(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_owner_wallet(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_owner_wallet(text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_current_user_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_current_user_id() TO authenticated, service_role;

-- Public-callable (auth/onboarding/confirmation flows hit before login)
REVOKE ALL ON FUNCTION public.generate_auth_nonce(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.generate_auth_nonce(uuid) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.consume_auth_nonce(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consume_auth_nonce(text) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.consume_pending_operation(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consume_pending_operation(uuid, text) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_public_profile_by_wallet(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_profile_by_wallet(text) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_public_profiles_by_users(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_profiles_by_users(uuid[]) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.verify_wallet_ownership(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_wallet_ownership(text, text, text) TO anon, authenticated, service_role;

-- Trigger-only functions (no callers other than triggers; revoke from PUBLIC to silence linter)
REVOKE ALL ON FUNCTION public.log_pool_changes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_sensitive_profile_updates() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_monitoring_alert_timestamp() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_proposal_vote_counts() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_wallet_connection() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_wallet_field_modification() FROM PUBLIC, anon, authenticated;

-- ===== 2) Tables with RLS enabled but no policy — add explicit deny =====
-- Only service_role (which bypasses RLS) may access these tables.

CREATE POLICY "Deny all client access" ON public.moonpay_webhook_events
  FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

CREATE POLICY "Deny all client access" ON public.user_2fa_secrets
  FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

-- Revoke direct Data API privileges as defense-in-depth
REVOKE ALL ON TABLE public.moonpay_webhook_events FROM anon, authenticated;
REVOKE ALL ON TABLE public.user_2fa_secrets FROM anon, authenticated;
GRANT ALL ON TABLE public.moonpay_webhook_events TO service_role;
GRANT ALL ON TABLE public.user_2fa_secrets TO service_role;
