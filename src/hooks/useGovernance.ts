import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { useToast } from '@/components/ui/use-toast';

export interface Proposal {
  id: string;
  title: string;
  description: string;
  proposer: string;
  status: 'active' | 'passed' | 'rejected' | 'executed' | 'expired';
  votesFor: string;
  votesAgainst: string;
  votesAbstain: string;
  startTime: number;
  endTime: number;
  executionTime?: number;
  quorum: string;
  actions: ProposalAction[];
}

export interface ProposalAction {
  target: string;
  value: string;
  signature: string;
  calldata: string;
}

export interface VotingPower {
  balance: string;
  delegated: string;
  delegatedTo?: string;
  votes: string;
}

export const useGovernance = () => {
  const { address, signer } = useUnifiedWallet();
  const { provider } = useNetwork();
  const { toast } = useToast();
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [votingPower, setVotingPower] = useState<VotingPower | null>(null);
  const [loading, setLoading] = useState(false);

  // Mock data for demonstration
  useEffect(() => {
    const mockProposals: Proposal[] = [
      {
        id: '1',
        title: 'Increase Liquidity Mining Rewards',
        description: 'Proposal to increase farming rewards by 25% for the next quarter to attract more liquidity providers.',
        proposer: '0x1234...5678',
        status: 'active',
        votesFor: '125000',
        votesAgainst: '45000',
        votesAbstain: '5000',
        startTime: Date.now() - 2 * 24 * 60 * 60 * 1000,
        endTime: Date.now() + 5 * 24 * 60 * 60 * 1000,
        quorum: '100000',
        actions: []
      },
      {
        id: '2',
        title: 'Add New Trading Pair: USDC/DAI',
        description: 'Proposal to add USDC/DAI trading pair with 0.05% fee tier.',
        proposer: '0xabcd...efgh',
        status: 'active',
        votesFor: '89000',
        votesAgainst: '12000',
        votesAbstain: '3000',
        startTime: Date.now() - 1 * 24 * 60 * 60 * 1000,
        endTime: Date.now() + 6 * 24 * 60 * 60 * 1000,
        quorum: '100000',
        actions: []
      },
      {
        id: '3',
        title: 'Treasury Allocation for Marketing',
        description: 'Allocate 50,000 USDC from treasury for Q1 marketing initiatives.',
        proposer: '0x9999...1111',
        status: 'passed',
        votesFor: '150000',
        votesAgainst: '30000',
        votesAbstain: '10000',
        startTime: Date.now() - 10 * 24 * 60 * 60 * 1000,
        endTime: Date.now() - 3 * 24 * 60 * 60 * 1000,
        executionTime: Date.now() - 2 * 24 * 60 * 60 * 1000,
        quorum: '100000',
        actions: []
      }
    ];

    setProposals(mockProposals);

    if (address) {
      setVotingPower({
        balance: '10000',
        delegated: '0',
        votes: '10000'
      });
    }
  }, [address]);

  const createProposal = async (
    title: string,
    description: string,
    actions: ProposalAction[]
  ) => {
    if (!signer || !address) {
      toast({
        title: "Wallet not connected",
        description: "Please connect your wallet to create a proposal",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // In production, this would interact with Governor contract
      // const governorContract = new ethers.Contract(GOVERNOR_ADDRESS, GOVERNOR_ABI, signer);
      // const tx = await governorContract.propose(targets, values, signatures, calldatas, description);
      // await tx.wait();

      // Mock implementation
      await new Promise(resolve => setTimeout(resolve, 2000));

      const newProposal: Proposal = {
        id: String(proposals.length + 1),
        title,
        description,
        proposer: address,
        status: 'active',
        votesFor: '0',
        votesAgainst: '0',
        votesAbstain: '0',
        startTime: Date.now(),
        endTime: Date.now() + 7 * 24 * 60 * 60 * 1000,
        quorum: '100000',
        actions
      };

      setProposals([newProposal, ...proposals]);

      toast({
        title: "Proposal created",
        description: "Your proposal has been submitted successfully"
      });

      return newProposal.id;
    } catch (error) {
      console.error('Create proposal error:', error);
      toast({
        title: "Failed to create proposal",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const castVote = async (
    proposalId: string,
    support: 0 | 1 | 2 // 0 = against, 1 = for, 2 = abstain
  ) => {
    if (!signer || !address) {
      toast({
        title: "Wallet not connected",
        description: "Please connect your wallet to vote",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // In production, this would interact with Governor contract
      // const governorContract = new ethers.Contract(GOVERNOR_ADDRESS, GOVERNOR_ABI, signer);
      // const tx = await governorContract.castVote(proposalId, support);
      // await tx.wait();

      // Mock implementation
      await new Promise(resolve => setTimeout(resolve, 1500));

      setProposals(proposals.map(p => {
        if (p.id === proposalId) {
          const votePower = votingPower?.votes || '0';
          return {
            ...p,
            votesFor: support === 1 ? String(Number(p.votesFor) + Number(votePower)) : p.votesFor,
            votesAgainst: support === 0 ? String(Number(p.votesAgainst) + Number(votePower)) : p.votesAgainst,
            votesAbstain: support === 2 ? String(Number(p.votesAbstain) + Number(votePower)) : p.votesAbstain
          };
        }
        return p;
      }));

      toast({
        title: "Vote cast successfully",
        description: `Your vote has been recorded`
      });
    } catch (error) {
      console.error('Cast vote error:', error);
      toast({
        title: "Failed to cast vote",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const delegateVotes = async (delegatee: string) => {
    if (!signer || !address) {
      toast({
        title: "Wallet not connected",
        description: "Please connect your wallet to delegate",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // In production, this would interact with governance token contract
      // const tokenContract = new ethers.Contract(TOKEN_ADDRESS, TOKEN_ABI, signer);
      // const tx = await tokenContract.delegate(delegatee);
      // await tx.wait();

      // Mock implementation
      await new Promise(resolve => setTimeout(resolve, 1500));

      setVotingPower(prev => prev ? {
        ...prev,
        delegatedTo: delegatee,
        delegated: prev.balance,
        votes: '0'
      } : null);

      toast({
        title: "Votes delegated",
        description: `Successfully delegated votes to ${delegatee.slice(0, 6)}...${delegatee.slice(-4)}`
      });
    } catch (error) {
      console.error('Delegate error:', error);
      toast({
        title: "Failed to delegate",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const executeProposal = async (proposalId: string) => {
    if (!signer || !address) {
      toast({
        title: "Wallet not connected",
        description: "Please connect your wallet to execute",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // In production, this would interact with Governor contract
      // const governorContract = new ethers.Contract(GOVERNOR_ADDRESS, GOVERNOR_ABI, signer);
      // const tx = await governorContract.execute(proposalId);
      // await tx.wait();

      // Mock implementation
      await new Promise(resolve => setTimeout(resolve, 2000));

      setProposals(proposals.map(p => 
        p.id === proposalId 
          ? { ...p, status: 'executed' as const, executionTime: Date.now() }
          : p
      ));

      toast({
        title: "Proposal executed",
        description: "The proposal has been executed successfully"
      });
    } catch (error) {
      console.error('Execute proposal error:', error);
      toast({
        title: "Failed to execute proposal",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getProposalState = (proposal: Proposal): string => {
    const now = Date.now();
    
    if (proposal.status === 'executed') return 'Executed';
    if (now < proposal.startTime) return 'Pending';
    if (now > proposal.endTime) {
      const totalVotes = Number(proposal.votesFor) + Number(proposal.votesAgainst) + Number(proposal.votesAbstain);
      const quorumReached = totalVotes >= Number(proposal.quorum);
      const passed = Number(proposal.votesFor) > Number(proposal.votesAgainst);
      
      if (!quorumReached) return 'Failed (No Quorum)';
      return passed ? 'Passed' : 'Rejected';
    }
    
    return 'Active';
  };

  return {
    proposals,
    votingPower,
    loading,
    createProposal,
    castVote,
    delegateVotes,
    executeProposal,
    getProposalState
  };
};
