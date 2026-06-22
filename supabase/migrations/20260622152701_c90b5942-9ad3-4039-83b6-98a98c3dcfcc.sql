
-- 1) whatsapp_messages: re-scope SELECT policy to explicitly exclude anon role
DROP POLICY IF EXISTS "Users can view their own messages" ON public.whatsapp_messages;
DROP POLICY IF EXISTS "Users can insert their own messages" ON public.whatsapp_messages;

CREATE POLICY "Users can view their own messages"
ON public.whatsapp_messages
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert their own messages"
ON public.whatsapp_messages
FOR INSERT
TO authenticated
WITH CHECK ((SELECT auth.uid()) = user_id);

-- 2) telegram_pairing_codes: allow owners to read/delete their own pairing codes
CREATE POLICY "Users can view their own pairing codes"
ON public.telegram_pairing_codes
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete their own pairing codes"
ON public.telegram_pairing_codes
FOR DELETE
TO authenticated
USING ((SELECT auth.uid()) = user_id);

-- 3) Convert read-only SECURITY DEFINER helpers (that do not need elevated privileges)
-- to SECURITY INVOKER so they are no longer flagged by the linter.
ALTER FUNCTION public.get_current_user_id() SECURITY INVOKER;
ALTER FUNCTION public.is_owner_wallet(text) SECURITY INVOKER;
ALTER FUNCTION public.is_email_verified(uuid) SECURITY INVOKER;
ALTER FUNCTION public.calculate_swap_output(uuid, numeric, text) SECURITY INVOKER;
ALTER FUNCTION public.get_pool_by_tokens(text, text) SECURITY INVOKER;
ALTER FUNCTION public.get_public_profile_by_wallet(text) SECURITY INVOKER;
ALTER FUNCTION public.get_public_profiles_by_users(uuid[]) SECURITY INVOKER;
ALTER FUNCTION public.calculate_user_portfolio_value(uuid) SECURITY INVOKER;
ALTER FUNCTION public.get_recent_transactions(uuid, integer) SECURITY INVOKER;
ALTER FUNCTION public.get_user_voting_power(uuid) SECURITY INVOKER;

-- Functions that MUST remain SECURITY DEFINER because they write to tables
-- the user cannot directly modify (auth nonces, pending operations, mining boosts,
-- governance execution) keep their privileges. Revoke from PUBLIC to be safe;
-- authenticated grant remains because users must call these RPCs.
REVOKE EXECUTE ON FUNCTION public.consume_pending_operation(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.consume_auth_nonce(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.generate_auth_nonce(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.apply_time_lock_boost(uuid, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.execute_governance_proposal(uuid) FROM PUBLIC, anon;
