-- Create governance proposal tables
CREATE TABLE public.governance_proposals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  proposer_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'succeeded', 'defeated', 'executed')),
  for_votes NUMERIC DEFAULT 0,
  against_votes NUMERIC DEFAULT 0,
  total_votes NUMERIC DEFAULT 0,
  start_block BIGINT NOT NULL DEFAULT 0,
  end_block BIGINT NOT NULL DEFAULT 0,
  execution_delay INTEGER DEFAULT 86400,
  execution_eta TIMESTAMP WITH TIME ZONE,
  actions JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  executed_at TIMESTAMP WITH TIME ZONE
);

-- Create governance votes table
CREATE TABLE public.governance_votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  proposal_id UUID NOT NULL REFERENCES public.governance_proposals(id) ON DELETE CASCADE,
  voter_id UUID NOT NULL,
  support BOOLEAN NOT NULL,
  voting_power NUMERIC NOT NULL DEFAULT 0,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create governance delegations table
CREATE TABLE public.governance_delegations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  delegator_id UUID NOT NULL,
  delegate_id UUID NOT NULL,
  voting_power NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(delegator_id)
);

-- Enable Row Level Security
ALTER TABLE public.governance_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.governance_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.governance_delegations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for governance_proposals
CREATE POLICY "Anyone can view proposals" 
ON public.governance_proposals 
FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can create proposals" 
ON public.governance_proposals 
FOR INSERT 
WITH CHECK (auth.uid() = proposer_id);

CREATE POLICY "System can update proposals" 
ON public.governance_proposals 
FOR UPDATE 
USING (true);

-- RLS Policies for governance_votes
CREATE POLICY "Anyone can view votes" 
ON public.governance_votes 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create their own votes" 
ON public.governance_votes 
FOR INSERT 
WITH CHECK (auth.uid() = voter_id);

CREATE POLICY "Users can view their own votes" 
ON public.governance_votes 
FOR UPDATE 
USING (auth.uid() = voter_id);

-- RLS Policies for governance_delegations
CREATE POLICY "Users can view delegations" 
ON public.governance_delegations 
FOR SELECT 
USING (auth.uid() = delegator_id OR auth.uid() = delegate_id);

CREATE POLICY "Users can create their own delegations" 
ON public.governance_delegations 
FOR INSERT 
WITH CHECK (auth.uid() = delegator_id);

CREATE POLICY "Users can update their own delegations" 
ON public.governance_delegations 
FOR UPDATE 
USING (auth.uid() = delegator_id);

-- Create indexes for better performance
CREATE INDEX idx_governance_proposals_status ON public.governance_proposals(status);
CREATE INDEX idx_governance_proposals_proposer ON public.governance_proposals(proposer_id);
CREATE INDEX idx_governance_votes_proposal ON public.governance_votes(proposal_id);
CREATE INDEX idx_governance_votes_voter ON public.governance_votes(voter_id);
CREATE INDEX idx_governance_delegations_delegator ON public.governance_delegations(delegator_id);
CREATE INDEX idx_governance_delegations_delegate ON public.governance_delegations(delegate_id);

-- Add triggers for updated_at
CREATE TRIGGER update_governance_proposals_updated_at
BEFORE UPDATE ON public.governance_proposals
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_governance_delegations_updated_at
BEFORE UPDATE ON public.governance_delegations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to calculate user voting power
CREATE OR REPLACE FUNCTION public.get_user_voting_power(p_user_id UUID)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  user_balance NUMERIC := 0;
  delegated_power NUMERIC := 0;
BEGIN
  -- Calculate user's token balance (mock for now)
  user_balance := 1000;
  
  -- Add delegated voting power
  SELECT COALESCE(SUM(voting_power), 0)
  INTO delegated_power
  FROM public.governance_delegations
  WHERE delegate_id = p_user_id;
  
  RETURN user_balance + delegated_power;
END;
$$;

-- Function to update proposal vote counts
CREATE OR REPLACE FUNCTION public.update_proposal_vote_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  UPDATE public.governance_proposals
  SET 
    for_votes = (
      SELECT COALESCE(SUM(voting_power), 0)
      FROM public.governance_votes 
      WHERE proposal_id = NEW.proposal_id AND support = true
    ),
    against_votes = (
      SELECT COALESCE(SUM(voting_power), 0)
      FROM public.governance_votes 
      WHERE proposal_id = NEW.proposal_id AND support = false
    ),
    total_votes = (
      SELECT COALESCE(SUM(voting_power), 0)
      FROM public.governance_votes 
      WHERE proposal_id = NEW.proposal_id
    ),
    updated_at = now()
  WHERE id = NEW.proposal_id;
  
  RETURN NEW;
END;
$$;

-- Create trigger to auto-update vote counts
CREATE TRIGGER update_proposal_votes_trigger
AFTER INSERT OR UPDATE ON public.governance_votes
FOR EACH ROW
EXECUTE FUNCTION public.update_proposal_vote_counts();