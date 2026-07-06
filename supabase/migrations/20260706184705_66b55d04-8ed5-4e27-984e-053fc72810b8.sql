
-- 1. Fix wallet_is_registered to require wallet belongs to caller
CREATE OR REPLACE FUNCTION public.wallet_is_registered(p_wallet text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM public.profiles
       WHERE user_id = auth.uid()
         AND wallet_address IS NOT NULL
         AND lower(wallet_address) = lower(p_wallet)
     );
$function$;

-- 2. Revoke EXECUTE on SECURITY DEFINER functions not intended to be callable via API
REVOKE EXECUTE ON FUNCTION public.admin_set_wallet(uuid, text, boolean, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_sensitive_profile_updates() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.log_pool_changes() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_monitoring_alert_timestamp() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_login_attempts() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_monitoring_metrics() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.calculate_mining_rewards(uuid, uuid, numeric) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.verify_wallet_ownership(text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.consume_auth_nonce(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_auth_nonce(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_proposal_vote_counts() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.execute_governance_proposal(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.wallet_is_registered(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_owner_wallet(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_email_verified(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.consume_pending_operation(uuid, text) FROM PUBLIC, anon;

-- 3. Restrict whatsapp_messages policies to non-anonymous authenticated users
DROP POLICY IF EXISTS "Users can view their own messages" ON public.whatsapp_messages;
CREATE POLICY "Users can view their own messages"
  ON public.whatsapp_messages
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

DROP POLICY IF EXISTS "Users can insert their own messages" ON public.whatsapp_messages;
CREATE POLICY "Users can insert their own messages"
  ON public.whatsapp_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );
