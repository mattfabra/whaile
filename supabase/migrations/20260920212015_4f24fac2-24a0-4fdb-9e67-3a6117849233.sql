-- 1) Governance: server-side enforcement of voting power
CREATE OR REPLACE FUNCTION public.enforce_governance_voting_power()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.voting_power := public.get_user_voting_power(auth.uid());
  ELSE
    NEW.voting_power := OLD.voting_power;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_voting_power_votes ON public.governance_votes;
CREATE TRIGGER enforce_voting_power_votes
BEFORE INSERT OR UPDATE ON public.governance_votes
FOR EACH ROW EXECUTE FUNCTION public.enforce_governance_voting_power();

DROP TRIGGER IF EXISTS enforce_voting_power_delegations ON public.governance_delegations;
CREATE TRIGGER enforce_voting_power_delegations
BEFORE INSERT OR UPDATE ON public.governance_delegations
FOR EACH ROW EXECUTE FUNCTION public.enforce_governance_voting_power();

-- 2) Tighten UPDATE policies with WITH CHECK
DROP POLICY IF EXISTS "Users can view their own votes" ON public.governance_votes;
CREATE POLICY "Users can update their own votes"
ON public.governance_votes
FOR UPDATE
TO authenticated
USING (auth.uid() = voter_id)
WITH CHECK (auth.uid() = voter_id);

DROP POLICY IF EXISTS "Users can update their own delegations" ON public.governance_delegations;
CREATE POLICY "Users can update their own delegations"
ON public.governance_delegations
FOR UPDATE
TO authenticated
USING (auth.uid() = delegator_id)
WITH CHECK (auth.uid() = delegator_id);

-- 3) wallet_position_basis: explicitly authenticated-only
DROP POLICY IF EXISTS "Owner can manage its wallet basis" ON public.wallet_position_basis;
CREATE POLICY "Owner can manage its wallet basis"
ON public.wallet_position_basis
FOR ALL
TO authenticated
USING (auth.uid() IS NOT NULL AND public.owns_wallet(wallet_address))
WITH CHECK (auth.uid() IS NOT NULL AND public.owns_wallet(wallet_address));

-- 4) SECURITY DEFINER functions must not be callable by anonymous visitors
REVOKE EXECUTE ON FUNCTION public.claim_identity(text, text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.claim_mining_rewards(uuid[]) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.link_active_wallet(text, text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.owns_wallet(text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.wallet_is_registered(text) FROM anon, PUBLIC;

GRANT EXECUTE ON FUNCTION public.claim_identity(text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.claim_mining_rewards(uuid[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.link_active_wallet(text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.owns_wallet(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.wallet_is_registered(text) TO authenticated, service_role;