import { ethers } from 'ethers';
import { WHAILE_GOVERNOR_ABI, WHAILE_TOKEN_ABI } from './abis';

export enum ProposalState {
  Pending = 0,
  Active = 1,
  Canceled = 2,
  Defeated = 3,
  Succeeded = 4,
  Queued = 5,
  Expired = 6,
  Executed = 7
}

export enum VoteType {
  Against = 0,
  For = 1,
  Abstain = 2
}

export interface ProposalVotes {
  againstVotes: string;
  forVotes: string;
  abstainVotes: string;
}

export interface GovernanceParams {
  votingDelay: number;
  votingPeriod: number;
  proposalThreshold: string;
  quorum: string;
}

class GovernanceContractService {
  private provider: ethers.Provider | null = null;
  private signer: ethers.Signer | null = null;
  private governorAddress: string = '';
  private tokenAddress: string = '';

  initialize(
    provider: ethers.Provider,
    signer?: ethers.Signer,
    governorAddress?: string,
    tokenAddress?: string
  ) {
    this.provider = provider;
    this.signer = signer || null;
    if (governorAddress) {
      this.governorAddress = governorAddress;
    }
    if (tokenAddress) {
      this.tokenAddress = tokenAddress;
    }
  }

  private ensureInitialized() {
    if (!this.provider || !this.governorAddress) {
      throw new Error('GovernanceContractService not initialized');
    }
  }

  private getGovernorContract(withSigner: boolean = false): ethers.Contract {
    this.ensureInitialized();
    const signerOrProvider = withSigner && this.signer ? this.signer : this.provider;
    return new ethers.Contract(this.governorAddress, WHAILE_GOVERNOR_ABI, signerOrProvider);
  }

  private getTokenContract(withSigner: boolean = false): ethers.Contract {
    if (!this.tokenAddress) {
      throw new Error('Token address not set');
    }
    const signerOrProvider = withSigner && this.signer ? this.signer : this.provider;
    return new ethers.Contract(this.tokenAddress, WHAILE_TOKEN_ABI, signerOrProvider);
  }

  // Governance Parameters
  async getGovernanceParams(): Promise<GovernanceParams> {
    const contract = this.getGovernorContract();
    const currentBlock = await this.provider!.getBlockNumber();
    
    const [votingDelay, votingPeriod, proposalThreshold, quorum] = await Promise.all([
      contract.votingDelay(),
      contract.votingPeriod(),
      contract.proposalThreshold(),
      contract.quorum(currentBlock)
    ]);

    return {
      votingDelay: Number(votingDelay),
      votingPeriod: Number(votingPeriod),
      proposalThreshold: ethers.formatEther(proposalThreshold),
      quorum: ethers.formatEther(quorum)
    };
  }

  // Proposal Functions
  async createProposal(
    targets: string[],
    values: bigint[],
    calldatas: string[],
    description: string
  ): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) {
      throw new Error('Signer required for creating proposals');
    }

    const contract = this.getGovernorContract(true);
    return await contract.propose(targets, values, calldatas, description);
  }

  async getProposalState(proposalId: string): Promise<ProposalState> {
    const contract = this.getGovernorContract();
    const state = await contract.state(proposalId);
    return Number(state) as ProposalState;
  }

  async getProposalVotes(proposalId: string): Promise<ProposalVotes> {
    const contract = this.getGovernorContract();
    const [againstVotes, forVotes, abstainVotes] = await contract.proposalVotes(proposalId);

    return {
      againstVotes: ethers.formatEther(againstVotes),
      forVotes: ethers.formatEther(forVotes),
      abstainVotes: ethers.formatEther(abstainVotes)
    };
  }

  async getProposalSnapshot(proposalId: string): Promise<number> {
    const contract = this.getGovernorContract();
    const snapshot = await contract.proposalSnapshot(proposalId);
    return Number(snapshot);
  }

  async getProposalDeadline(proposalId: string): Promise<number> {
    const contract = this.getGovernorContract();
    const deadline = await contract.proposalDeadline(proposalId);
    return Number(deadline);
  }

  // Voting Functions
  async castVote(
    proposalId: string,
    support: VoteType
  ): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) {
      throw new Error('Signer required for voting');
    }

    const contract = this.getGovernorContract(true);
    return await contract.castVote(proposalId, support);
  }

  async castVoteWithReason(
    proposalId: string,
    support: VoteType,
    reason: string
  ): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) {
      throw new Error('Signer required for voting');
    }

    const contract = this.getGovernorContract(true);
    return await contract.castVoteWithReason(proposalId, support, reason);
  }

  async getVotingPower(address: string, blockNumber?: number): Promise<string> {
    const contract = this.getTokenContract();
    const block = blockNumber || (await this.provider!.getBlockNumber());
    const votes = await contract.getVotes(address, block);
    return ethers.formatEther(votes);
  }

  async getCurrentVotingPower(address: string): Promise<string> {
    const contract = this.getTokenContract();
    const votes = await contract.getVotes(address);
    return ethers.formatEther(votes);
  }

  // Execution Functions
  async queueProposal(
    targets: string[],
    values: bigint[],
    calldatas: string[],
    descriptionHash: string
  ): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) {
      throw new Error('Signer required for queuing');
    }

    const contract = this.getGovernorContract(true);
    return await contract.queue(targets, values, calldatas, descriptionHash);
  }

  async executeProposal(
    targets: string[],
    values: bigint[],
    calldatas: string[],
    descriptionHash: string
  ): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) {
      throw new Error('Signer required for execution');
    }

    const contract = this.getGovernorContract(true);
    return await contract.execute(targets, values, calldatas, descriptionHash);
  }

  // Delegation
  async delegate(delegatee: string): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) {
      throw new Error('Signer required for delegation');
    }

    const contract = this.getTokenContract(true);
    return await contract.delegate(delegatee);
  }

  async getDelegates(address: string): Promise<string> {
    const contract = this.getTokenContract();
    return await contract.delegates(address);
  }

  // Utility Functions
  getProposalId(
    targets: string[],
    values: bigint[],
    calldatas: string[],
    descriptionHash: string
  ): string {
    const abiCoder = ethers.AbiCoder.defaultAbiCoder();
    const encoded = abiCoder.encode(
      ['address[]', 'uint256[]', 'bytes[]', 'bytes32'],
      [targets, values, calldatas, descriptionHash]
    );
    return ethers.keccak256(encoded);
  }

  hashDescription(description: string): string {
    return ethers.keccak256(ethers.toUtf8Bytes(description));
  }

  encodeCalldata(functionSignature: string, args: any[]): string {
    const iface = new ethers.Interface([functionSignature]);
    const functionName = functionSignature.split('(')[0].split(' ').pop()!;
    return iface.encodeFunctionData(functionName, args);
  }
}

export const governanceContractService = new GovernanceContractService();
