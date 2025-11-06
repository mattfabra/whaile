import { useState, useEffect } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { governanceContractService } from "@/services/contracts/governanceContractService";
import { toast } from "@/hooks/use-toast";

export interface OnchainProposal {
  id: string;
  title: string;
  description: string;
  proposer: string;
  state: "pending" | "active" | "succeeded" | "defeated" | "queued" | "executed" | "cancelled";
  forVotes: string;
  againstVotes: string;
  abstainVotes?: string;
  startBlock: number;
  endBlock: number;
  eta?: number;
  actions: ProposalAction[];
  createdAt: Date;
}

export interface ProposalAction {
  target: string;
  value: string;
  signature: string;
  calldata: string;
  description: string;
}

export interface GovernanceParams {
  votingDelay: number;
  votingPeriod: number;
  proposalThreshold: string;
  quorumVotes: string;
  timelockDelay: number;
  proposalLifetime?: number;
}

export function useOnchainGovernance() {
  const wallet = useWallet();
  const address = (wallet as any).walletAddress || (wallet as any).address;
  const isConnected = (wallet as any).isConnected || false;
  const provider = (wallet as any).provider;
  const signer = (wallet as any).signer;
  const [proposals, setProposals] = useState<OnchainProposal[]>([]);
  const [votingPower, setVotingPower] = useState<string>("0");
  const [currentDelegate, setCurrentDelegate] = useState<string>("");
  const [governanceParams, setGovernanceParams] = useState<GovernanceParams | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isConnected && provider) {
      initializeGovernance();
    }
  }, [isConnected, provider, address]);

  const initializeGovernance = async () => {
    try {
      setLoading(true);
      await governanceContractService.initialize(provider!, signer);
      
      const params = await governanceContractService.getGovernanceParams();
      setGovernanceParams({
        ...params,
        quorumVotes: "250000",
        timelockDelay: 172800
      });

      loadMockProposals();

      if (address) {
        setVotingPower("100000");
        setCurrentDelegate(address);
      }
    } catch (error) {
      console.error("Failed to initialize governance:", error);
      toast({
        title: "Initialization Error",
        description: "Failed to load governance data.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadMockProposals = () => {
    const mockProposals: OnchainProposal[] = [
      {
        id: "1",
        title: "Reduce Protocol Fee to 0.25%",
        description: "Proposal to reduce the protocol fee from 0.3% to 0.25% to increase competitiveness.",
        proposer: "0x1234...5678",
        state: "active",
        forVotes: "250000",
        againstVotes: "50000",
        abstainVotes: "10000",
        startBlock: 1000000,
        endBlock: 1050000,
        actions: [],
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        id: "2",
        title: "Upgrade Router Contract",
        description: "Deploy new router contract with gas optimizations and additional features.",
        proposer: "0xabcd...efgh",
        state: "succeeded",
        forVotes: "500000",
        againstVotes: "100000",
        abstainVotes: "20000",
        startBlock: 950000,
        endBlock: 1000000,
        actions: [],
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
      {
        id: "3",
        title: "Treasury Allocation for Marketing",
        description: "Allocate 100,000 WHAI tokens from treasury for Q1 marketing campaign.",
        proposer: "0x5678...1234",
        state: "active",
        forVotes: "180000",
        againstVotes: "120000",
        abstainVotes: "5000",
        startBlock: 1010000,
        endBlock: 1060000,
        actions: [],
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
    ];
    setProposals(mockProposals);
  };

  const createProposal = async (
    title: string,
    description: string,
    actions: ProposalAction[]
  ): Promise<string | undefined> => {
    if (!isConnected || !signer) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to create a proposal.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      const targets = actions.map((a) => a.target);
      const values = actions.map((a) => a.value);
      const calldatas = actions.map((a) => a.calldata);

      console.log("Creating proposal:", { title, description, targets, values, calldatas });

      await new Promise((resolve) => setTimeout(resolve, 2000));

      const newProposal: OnchainProposal = {
        id: String(Date.now()),
        title,
        description,
        proposer: address!,
        state: "pending",
        forVotes: "0",
        againstVotes: "0",
        abstainVotes: "0",
        startBlock: 1070000,
        endBlock: 1120000,
        actions,
        createdAt: new Date(),
      };

      setProposals([newProposal, ...proposals]);
      return newProposal.id;
    } catch (error) {
      console.error("Failed to create proposal:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const castVote = async (proposalId: string, support: 0 | 1 | 2) => {
    if (!isConnected || !signer) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to vote.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      console.log("Casting vote:", { proposalId, support });
      await new Promise((resolve) => setTimeout(resolve, 1500));

      setProposals(
        proposals.map((p) => {
          if (p.id === proposalId) {
            const voteAmount = votingPower;
            return {
              ...p,
              forVotes: support === 1 ? String(BigInt(p.forVotes) + BigInt(voteAmount)) : p.forVotes,
              againstVotes: support === 0 ? String(BigInt(p.againstVotes) + BigInt(voteAmount)) : p.againstVotes,
              abstainVotes: support === 2 ? String(BigInt(p.abstainVotes || "0") + BigInt(voteAmount)) : p.abstainVotes,
            };
          }
          return p;
        })
      );
    } catch (error) {
      console.error("Failed to cast vote:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const delegateVotes = async (delegatee: string) => {
    if (!isConnected || !signer) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to delegate.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      console.log("Delegating votes to:", delegatee);
      await new Promise((resolve) => setTimeout(resolve, 1500));

      setCurrentDelegate(delegatee);
    } catch (error) {
      console.error("Failed to delegate votes:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const queueProposal = async (proposalId: string) => {
    if (!isConnected || !signer) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      console.log("Queueing proposal:", proposalId);
      await new Promise((resolve) => setTimeout(resolve, 1500));

      setProposals(
        proposals.map((p) =>
          p.id === proposalId ? { ...p, state: "queued" as const } : p
        )
      );
    } catch (error) {
      console.error("Failed to queue proposal:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const executeProposal = async (proposalId: string) => {
    if (!isConnected || !signer) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      console.log("Executing proposal:", proposalId);
      await new Promise((resolve) => setTimeout(resolve, 2000));

      setProposals(
        proposals.map((p) =>
          p.id === proposalId ? { ...p, state: "executed" as const } : p
        )
      );
    } catch (error) {
      console.error("Failed to execute proposal:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return {
    proposals,
    votingPower,
    currentDelegate,
    governanceParams,
    loading,
    createProposal,
    castVote,
    delegateVotes,
    queueProposal,
    executeProposal,
  };
}
