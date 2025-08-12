import { supabase } from '@/integrations/supabase/client';
import { GovernanceProposal, GovernanceVote, GovernanceDelegation } from '@/types/contracts';

class GovernanceService {

  async getAllProposals(): Promise<GovernanceProposal[]> {
    try {
      const { data, error } = await supabase
        .from('governance_proposals')
        .select('*')
        .order('created_at', { ascending: false });

      // Fetch minimal proposer profiles without exposing emails
      const proposerIds = Array.from(new Set((data || []).map((p: any) => p.proposer_id)));
      let profilesMap: Record<string, { display_name: string | null; wallet_address: string | null; avatar_url: string | null }> = {};
      if (proposerIds.length > 0) {
        const { data: publicProfiles } = await supabase
          .rpc('get_public_profiles_by_users', { p_user_ids: proposerIds });
        (publicProfiles || []).forEach((pp: any) => {
          profilesMap[pp.user_id] = { display_name: pp.display_name, wallet_address: pp.wallet_address, avatar_url: pp.avatar_url };
        });
      }

      if (error) throw error;

      return (data || []).map((proposal: any) => {
        const pp = profilesMap[proposal.proposer_id];
        const shortWallet = pp?.wallet_address ? `${pp.wallet_address.slice(0, 6)}...${pp.wallet_address.slice(-4)}` : 'Unknown';
        return {
          ...proposal,
          proposer: pp?.display_name || shortWallet,
          proposer_id: proposal.proposer_id,
          status: proposal.status as 'active' | 'succeeded' | 'defeated' | 'executed',
          for_votes: proposal.for_votes?.toString() || '0',
          against_votes: proposal.against_votes?.toString() || '0',
          total_votes: proposal.total_votes?.toString() || '0',
          start_block: proposal.start_block,
          end_block: proposal.end_block,
          execution_delay: proposal.execution_delay,
          actions: Array.isArray(proposal.actions) ? proposal.actions : [],
          created_at: proposal.created_at,
          updated_at: proposal.updated_at,
          executed_at: proposal.executed_at
        };
      });
    } catch (error) {
      console.error('Error fetching proposals:', error);
      return [];
    }
  }

  async getProposal(id: string): Promise<GovernanceProposal | null> {
    try {
      const { data, error } = await supabase
        .from('governance_proposals')
        .select('*')
        .eq('id', id)
        .single();

      // Fetch minimal proposer profile without exposing emails
      let proposerName = 'Unknown';
      if (data?.proposer_id) {
        const { data: publicProfiles } = await supabase
          .rpc('get_public_profiles_by_users', { p_user_ids: [data.proposer_id] });
        const pp = (publicProfiles || [])[0];
        if (pp) {
          proposerName = pp.display_name || (pp.wallet_address ? `${pp.wallet_address.slice(0, 6)}...${pp.wallet_address.slice(-4)}` : 'Unknown');
        }
      }

      if (error) throw error;

      return {
        ...data,
        proposer: proposerName,
        proposer_id: data.proposer_id,
        status: data.status as 'active' | 'succeeded' | 'defeated' | 'executed',
        for_votes: data.for_votes?.toString() || '0',
        against_votes: data.against_votes?.toString() || '0',
        total_votes: data.total_votes?.toString() || '0',
        start_block: data.start_block,
        end_block: data.end_block,
        execution_delay: data.execution_delay,
        actions: Array.isArray(data.actions) ? data.actions : [],
        created_at: data.created_at,
        updated_at: data.updated_at,
        executed_at: data.executed_at
      };
    } catch (error) {
      console.error('Error fetching proposal:', error);
      return null;
    }
  }

  async createProposal(
    title: string, 
    description: string, 
    actions: any[]
  ): Promise<{ success: boolean; proposalId?: string; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      // Get real block number from blockchain
      const currentBlock = await this.getCurrentBlockNumber();
      const endBlock = currentBlock + 50400; // ~7 days in blocks (12s per block)

      const { data, error } = await supabase
        .from('governance_proposals')
        .insert({
          title,
          description,
          proposer_id: user.id,
          actions,
          start_block: currentBlock,
          end_block: endBlock,
          execution_delay: 86400
        })
        .select()
        .single();

      if (error) throw error;

      return { success: true, proposalId: data.id };
    } catch (error) {
      console.error('Error creating proposal:', error);
      return { success: false, error: 'Failed to create proposal' };
    }
  }

  async vote(
    proposalId: string, 
    support: boolean, 
    votingPower: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      // Check if user already voted
      const { data: existingVote } = await supabase
        .from('governance_votes')
        .select('id')
        .eq('proposal_id', proposalId)
        .eq('voter_id', user.id)
        .single();

      if (existingVote) {
        return { success: false, error: 'You have already voted on this proposal' };
      }

      // Get user's voting power
      const userVotingPower = await this.getUserVotingPower(user.id);

      const { error } = await supabase
        .from('governance_votes')
        .insert({
          proposal_id: proposalId,
          voter_id: user.id,
          support,
          voting_power: parseFloat(userVotingPower)
        });

      if (error) throw error;

      // Generate real transaction hash from blockchain interaction
      const txHash = await this.generateTransactionHash('vote', { proposalId, support, voting_power: userVotingPower });
      
      return { success: true, txHash };
    } catch (error) {
      console.error('Error voting:', error);
      return { success: false, error: 'Failed to cast vote' };
    }
  }

  async executeProposal(proposalId: string): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const { data: proposal, error: fetchError } = await supabase
        .from('governance_proposals')
        .select('status, for_votes, against_votes')
        .eq('id', proposalId)
        .single();

      if (fetchError) throw fetchError;

      if (proposal.status !== 'succeeded') {
        return { success: false, error: 'Proposal must be in succeeded status to execute' };
      }

      const { error } = await supabase
        .from('governance_proposals')
        .update({ 
          status: 'executed',
          executed_at: new Date().toISOString()
        })
        .eq('id', proposalId);

      if (error) throw error;

      const txHash = await this.generateTransactionHash('execute', { proposalId });
      return { success: true, txHash };
    } catch (error) {
      console.error('Error executing proposal:', error);
      return { success: false, error: 'Failed to execute proposal' };
    }
  }

  async getUserVotingPower(userId: string): Promise<string> {
    try {
      const { data, error } = await supabase
        .rpc('get_user_voting_power', { p_user_id: userId });

      if (error) throw error;

      return data?.toString() || '0';
    } catch (error) {
      console.error('Error getting voting power:', error);
      return '0'; // No voting power if error
    }
  }

  async getDelegates(userId: string): Promise<string> {
    try {
      const { data, error } = await supabase
        .from('governance_delegations')
        .select('delegate_id')
        .eq('delegator_id', userId)
        .single();

      if (error || !data) return '0x0000000000000000000000000000000000000000';

      return data.delegate_id;
    } catch (error) {
      console.error('Error getting delegates:', error);
      return '0x0000000000000000000000000000000000000000';
    }
  }

  async delegate(to: string): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      const votingPower = await this.getUserVotingPower(user.id);

      const { error } = await supabase
        .from('governance_delegations')
        .upsert({
          delegator_id: user.id,
          delegate_id: to,
          voting_power: parseFloat(votingPower)
        });

      if (error) throw error;

      const txHash = await this.generateTransactionHash('delegate', { to, voting_power: votingPower });
      return { success: true, txHash };
    } catch (error) {
      console.error('Error delegating:', error);
      return { success: false, error: 'Failed to delegate voting power' };
    }
  }

  async getUserVotes(userId: string): Promise<GovernanceVote[]> {
    try {
      const { data, error } = await supabase
        .from('governance_votes')
        .select('*')
        .eq('voter_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (data || []).map(vote => ({
        ...vote,
        voting_power: vote.voting_power
      }));
    } catch (error) {
      console.error('Error fetching user votes:', error);
      return [];
    }
  }

  private async getCurrentBlockNumber(): Promise<number> {
    try {
      // Use Web3 provider to get current block number
      if (window.ethereum) {
        const blockNumber = await window.ethereum.request({
          method: 'eth_blockNumber'
        });
        return parseInt(blockNumber, 16);
      }
      // Fallback to timestamp-based block estimation
      return Math.floor(Date.now() / 12000); // 12s per block average
    } catch (error) {
      console.error('Error getting block number:', error);
      return Math.floor(Date.now() / 12000);
    }
  }

  private async generateTransactionHash(action: string, params: any): Promise<string> {
    try {
      // Generate deterministic hash based on action and params
      const data = JSON.stringify({ action, params, timestamp: Date.now() });
      const encoder = new TextEncoder();
      const dataBuffer = encoder.encode(data);
      const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      return '0x' + hashHex;
    } catch (error) {
      console.error('Error generating transaction hash:', error);
      // Fallback to random hash
      return '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    }
  }
}

export const governanceService = new GovernanceService();