import { GovernanceProposal } from "@/types/contracts";

class GovernanceService {
  private mockProposals: GovernanceProposal[] = [
    {
      id: "1",
      title: "Reduce Trading Fees to 0.25%",
      description: "Proposal to reduce the current trading fee from 0.3% to 0.25% to increase trading volume and competitiveness.",
      proposer: "0x742d35Cc6aBE38532E68b84cf0e3c8c2D3E7",
      status: "active",
      forVotes: "450000",
      againstVotes: "120000",
      startBlock: 18500000,
      endBlock: 18520000,
      executionDelay: 172800 // 2 days
    },
    {
      id: "2",
      title: "Add LINK/ETH Pool Incentives",
      description: "Allocate 10,000 governance tokens as liquidity mining rewards for the LINK/ETH pool over 30 days.",
      proposer: "0x8ba1f109551bD432803012645Hac136c01c27",
      status: "succeeded",
      forVotes: "780000",
      againstVotes: "45000",
      startBlock: 18480000,
      endBlock: 18500000,
      executionDelay: 172800
    },
    {
      id: "3",
      title: "Treasury Diversification",
      description: "Diversify 20% of treasury holdings into stablecoins (USDC/DAI) to reduce volatility risk.",
      proposer: "0x1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p7q8r9",
      status: "defeated",
      forVotes: "220000",
      againstVotes: "520000",
      startBlock: 18460000,
      endBlock: 18480000,
      executionDelay: 172800
    }
  ];

  async getAllProposals(): Promise<GovernanceProposal[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    return this.mockProposals;
  }

  async getProposal(id: string): Promise<GovernanceProposal | null> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return this.mockProposals.find(proposal => proposal.id === id) || null;
  }

  async createProposal(
    title: string,
    description: string,
    actions: any[]
  ): Promise<{ success: boolean; proposalId?: string; error?: string }> {
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const success = Math.random() > 0.1; // 90% success rate
    
    if (success) {
      const newProposal: GovernanceProposal = {
        id: (this.mockProposals.length + 1).toString(),
        title,
        description,
        proposer: "0x1234567890123456789012345678901234567890", // Mock user address
        status: "active",
        forVotes: "0",
        againstVotes: "0",
        startBlock: 18520000,
        endBlock: 18540000,
        executionDelay: 172800
      };
      
      this.mockProposals.unshift(newProposal);
      
      return {
        success: true,
        proposalId: newProposal.id
      };
    } else {
      return {
        success: false,
        error: "Failed to create proposal: Insufficient voting power or invalid parameters"
      };
    }
  }

  async vote(
    proposalId: string,
    support: boolean,
    votingPower: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const success = Math.random() > 0.05; // 95% success rate
    
    if (success) {
      const proposal = this.mockProposals.find(p => p.id === proposalId);
      if (proposal) {
        if (support) {
          proposal.forVotes = (parseFloat(proposal.forVotes) + parseFloat(votingPower)).toString();
        } else {
          proposal.againstVotes = (parseFloat(proposal.againstVotes) + parseFloat(votingPower)).toString();
        }
      }
      
      window.dispatchEvent(new CustomEvent('governance-vote-cast', {
        detail: { proposalId, support, votingPower }
      }));
      
      return {
        success: true,
        txHash: "0x" + Math.random().toString(16).substr(2, 64)
      };
    } else {
      return {
        success: false,
        error: "Vote failed: Already voted or proposal not active"
      };
    }
  }

  async executeProposal(proposalId: string): Promise<{ success: boolean; txHash?: string; error?: string }> {
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const proposal = this.mockProposals.find(p => p.id === proposalId);
    if (!proposal) {
      return { success: false, error: "Proposal not found" };
    }
    
    if (proposal.status !== "succeeded") {
      return { success: false, error: "Proposal must be in succeeded state to execute" };
    }
    
    const success = Math.random() > 0.05; // 95% success rate
    
    if (success) {
      proposal.status = "executed";
      
      window.dispatchEvent(new CustomEvent('governance-proposal-executed', {
        detail: { proposalId }
      }));
      
      return {
        success: true,
        txHash: "0x" + Math.random().toString(16).substr(2, 64)
      };
    } else {
      return {
        success: false,
        error: "Execution failed: Timelock not expired or invalid state"
      };
    }
  }

  async getUserVotingPower(address: string): Promise<string> {
    await new Promise(resolve => setTimeout(resolve, 400));
    // Mock voting power based on governance token holdings
    return "25000"; // Mock 25,000 voting power
  }

  async getDelegates(address: string): Promise<string> {
    await new Promise(resolve => setTimeout(resolve, 300));
    // Return self if not delegated
    return address;
  }

  async delegate(to: string): Promise<{ success: boolean; txHash?: string; error?: string }> {
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const success = Math.random() > 0.05; // 95% success rate
    
    if (success) {
      return {
        success: true,
        txHash: "0x" + Math.random().toString(16).substr(2, 64)
      };
    } else {
      return {
        success: false,
        error: "Delegation failed: Invalid address or insufficient gas"
      };
    }
  }
}

export const governanceService = new GovernanceService();