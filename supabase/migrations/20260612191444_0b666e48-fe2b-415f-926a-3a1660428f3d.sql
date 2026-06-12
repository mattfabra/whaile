
-- compliance_reports
ALTER POLICY "Users can insert their own compliance reports" ON public.compliance_reports TO authenticated;
ALTER POLICY "Users can view their own compliance reports" ON public.compliance_reports TO authenticated;

-- conversation_messages
ALTER POLICY "Users can insert messages in their sessions" ON public.conversation_messages TO authenticated;
ALTER POLICY "Users can view messages in their sessions" ON public.conversation_messages TO authenticated;

-- conversation_sessions
ALTER POLICY "Users can view their own sessions" ON public.conversation_sessions TO authenticated;
ALTER POLICY "Users can delete their own sessions" ON public.conversation_sessions TO authenticated;
ALTER POLICY "Users can update their own sessions" ON public.conversation_sessions TO authenticated;
ALTER POLICY "Users can create their own sessions" ON public.conversation_sessions TO authenticated;

-- governance_delegations
ALTER POLICY "Users can view delegations" ON public.governance_delegations TO authenticated;
ALTER POLICY "Users can create their own delegations" ON public.governance_delegations TO authenticated;
ALTER POLICY "Users can update their own delegations" ON public.governance_delegations TO authenticated;

-- governance_proposals — SELECT continua público; INSERT restringido
ALTER POLICY "Authenticated users can create proposals" ON public.governance_proposals TO authenticated;

-- governance_votes
ALTER POLICY "Voters can view their own votes" ON public.governance_votes TO authenticated;
ALTER POLICY "Users can view their own votes" ON public.governance_votes TO authenticated;
ALTER POLICY "Users can create their own votes" ON public.governance_votes TO authenticated;

-- kyc_verifications
ALTER POLICY "Users can view their own KYC verification" ON public.kyc_verifications TO authenticated;
ALTER POLICY "Users can insert their own KYC verification" ON public.kyc_verifications TO authenticated;

-- liquidity_mining_rewards
ALTER POLICY "Users can view their own rewards" ON public.liquidity_mining_rewards TO authenticated;
ALTER POLICY "Users can update their own rewards" ON public.liquidity_mining_rewards TO authenticated;

-- mining_boosts
ALTER POLICY "Users can view their own boosts" ON public.mining_boosts TO authenticated;

-- notifications
ALTER POLICY "Users can update their own notifications" ON public.notifications TO authenticated;
ALTER POLICY "Users can view their own notifications" ON public.notifications TO authenticated;

-- positions
ALTER POLICY "Users can view their own positions" ON public.positions TO authenticated;
ALTER POLICY "Users can insert their own positions" ON public.positions TO authenticated;
ALTER POLICY "Users can update their own positions" ON public.positions TO authenticated;

-- rwa_investments
ALTER POLICY "Owners can insert rwa investments" ON public.rwa_investments TO authenticated;

-- security_scans
ALTER POLICY "Users can update their own security scans" ON public.security_scans TO authenticated;
ALTER POLICY "Users can insert their own security scans" ON public.security_scans TO authenticated;
ALTER POLICY "Users can view their own security scans" ON public.security_scans TO authenticated;

-- security_sessions
ALTER POLICY "Users can insert their own sessions" ON public.security_sessions TO authenticated;
ALTER POLICY "Users can view their own sessions" ON public.security_sessions TO authenticated;
ALTER POLICY "Users can update their own sessions" ON public.security_sessions TO authenticated;
ALTER POLICY "Users can delete their own sessions" ON public.security_sessions TO authenticated;

-- transactions
ALTER POLICY "Users can view their own transactions" ON public.transactions TO authenticated;
ALTER POLICY "Users can update their own transactions" ON public.transactions TO authenticated;
ALTER POLICY "Users can insert their own transactions" ON public.transactions TO authenticated;
