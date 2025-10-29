import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { governanceContractService, ProposalState, VoteType } from '@/services/contracts/governanceContractService';
import { getContractAddresses } from '@/config/contractAddresses';
import { useToast } from '@/hooks/use-toast';

export interface OnchainProposal {
  id: string;
  proposer: string;
  title: string;
  description: string;
  state: ProposalState;
  forVotes: string;
  againstVotes: string;
  abstainVotes: string;
  startBlock: number;
  endBlock: number;
  eta?: number;
  createdAt: number;
}

export interface GovernanceParams {
  votingDelay: number;
  votingPeriod: number;
  proposalThreshold: string;
  quorum: string;
}

const PROPOSAL_STATES = {
  [ProposalState.Pending]: 'Pendente',
  [ProposalState.Active]: 'Ativo',
  [ProposalState.Canceled]: 'Cancelado',
  [ProposalState.Defeated]: 'Rejeitado',
  [ProposalState.Succeeded]: 'Aprovado',
  [ProposalState.Queued]: 'Em Fila',
  [ProposalState.Expired]: 'Expirado',
  [ProposalState.Executed]: 'Executado'
};

export const useOnchainGovernance = (
  provider?: ethers.Provider,
  signer?: ethers.Signer,
  address?: string,
  chainId?: number
) => {
  const [proposals, setProposals] = useState<OnchainProposal[]>([]);
  const [params, setParams] = useState<GovernanceParams | null>(null);
  const [votingPower, setVotingPower] = useState<string>('0');
  const [delegate, setDelegate] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const { toast } = useToast();

  // Initialize contract service
  useEffect(() => {
    if (provider && chainId) {
      const contracts = getContractAddresses(chainId);
      if (contracts?.WhaileGovernor && contracts.WhaileGovernor !== '' && 
          contracts?.WhaileToken && contracts.WhaileToken !== '') {
        governanceContractService.initialize(
          provider,
          signer,
          contracts.WhaileGovernor,
          contracts.WhaileToken
        );
        setIsInitialized(true);
      } else {
        setIsInitialized(false);
        console.warn('Governance contracts not deployed on this network');
      }
    }
  }, [provider, signer, chainId]);

  // Load governance parameters
  const loadParams = useCallback(async () => {
    if (!isInitialized) return;

    try {
      const governanceParams = await governanceContractService.getGovernanceParams();
      setParams(governanceParams);
    } catch (error) {
      console.error('Error loading governance params:', error);
    }
  }, [isInitialized]);

  // Load voting power
  const loadVotingPower = useCallback(async () => {
    if (!isInitialized || !address) return;

    try {
      const power = await governanceContractService.getCurrentVotingPower(address);
      setVotingPower(power);
    } catch (error) {
      console.error('Error loading voting power:', error);
    }
  }, [isInitialized, address]);

  // Load delegate
  const loadDelegate = useCallback(async () => {
    if (!isInitialized || !address) return;

    try {
      const delegatee = await governanceContractService.getDelegates(address);
      setDelegate(delegatee);
    } catch (error) {
      console.error('Error loading delegate:', error);
    }
  }, [isInitialized, address]);

  useEffect(() => {
    loadParams();
    loadVotingPower();
    loadDelegate();
  }, [loadParams, loadVotingPower, loadDelegate]);

  // Create proposal
  const createProposal = useCallback(async (
    targets: string[],
    values: bigint[],
    calldatas: string[],
    description: string
  ) => {
    if (!isInitialized || !signer) {
      throw new Error('Wallet not connected');
    }

    try {
      setIsLoading(true);

      // Check voting power
      const threshold = params?.proposalThreshold || '0';
      if (parseFloat(votingPower) < parseFloat(threshold)) {
        throw new Error(`Você precisa de ${threshold} WHAI delegados para criar propostas`);
      }

      const tx = await governanceContractService.createProposal(
        targets,
        values,
        calldatas,
        description
      );

      toast({
        title: 'Proposta criada!',
        description: 'Aguardando confirmação...'
      });

      await tx.wait();
      
      toast({
        title: 'Proposta confirmada!',
        description: 'A proposta foi criada com sucesso no blockchain.'
      });
    } catch (error: any) {
      console.error('Create proposal error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao criar proposta',
        description: error.message || 'Ocorreu um erro ao processar sua transação.'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, signer, votingPower, params, toast]);

  // Cast vote
  const vote = useCallback(async (proposalId: string, support: VoteType, reason?: string) => {
    if (!isInitialized || !signer) {
      throw new Error('Wallet not connected');
    }

    try {
      setIsLoading(true);

      const tx = reason
        ? await governanceContractService.castVoteWithReason(proposalId, support, reason)
        : await governanceContractService.castVote(proposalId, support);

      toast({
        title: 'Voto enviado!',
        description: 'Aguardando confirmação...'
      });

      await tx.wait();

      toast({
        title: 'Voto confirmado!',
        description: 'Seu voto foi registrado no blockchain.'
      });
    } catch (error: any) {
      console.error('Vote error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao votar',
        description: error.message || 'Ocorreu um erro ao processar sua transação.'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, signer, toast]);

  // Delegate votes
  const delegateVotes = useCallback(async (delegatee: string) => {
    if (!isInitialized || !signer) {
      throw new Error('Wallet not connected');
    }

    try {
      setIsLoading(true);

      const tx = await governanceContractService.delegate(delegatee);

      toast({
        title: 'Delegação enviada!',
        description: 'Aguardando confirmação...'
      });

      await tx.wait();

      toast({
        title: 'Delegação confirmada!',
        description: 'Seus votos foram delegados com sucesso.'
      });

      await loadDelegate();
    } catch (error: any) {
      console.error('Delegate error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao delegar',
        description: error.message || 'Ocorreu um erro ao processar sua transação.'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, signer, toast, loadDelegate]);

  // Queue proposal
  const queueProposal = useCallback(async (
    targets: string[],
    values: bigint[],
    calldatas: string[],
    descriptionHash: string
  ) => {
    if (!isInitialized || !signer) {
      throw new Error('Wallet not connected');
    }

    try {
      setIsLoading(true);

      const tx = await governanceContractService.queueProposal(
        targets,
        values,
        calldatas,
        descriptionHash
      );

      toast({
        title: 'Proposta colocada em fila!',
        description: 'Aguardando confirmação...'
      });

      await tx.wait();

      toast({
        title: 'Queue confirmado!',
        description: 'A proposta está agora na fila do Timelock.'
      });
    } catch (error: any) {
      console.error('Queue error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao colocar em fila',
        description: error.message || 'Ocorreu um erro ao processar sua transação.'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, signer, toast]);

  // Execute proposal
  const executeProposal = useCallback(async (
    targets: string[],
    values: bigint[],
    calldatas: string[],
    descriptionHash: string
  ) => {
    if (!isInitialized || !signer) {
      throw new Error('Wallet not connected');
    }

    try {
      setIsLoading(true);

      const tx = await governanceContractService.executeProposal(
        targets,
        values,
        calldatas,
        descriptionHash
      );

      toast({
        title: 'Execução iniciada!',
        description: 'Aguardando confirmação...'
      });

      await tx.wait();

      toast({
        title: 'Proposta executada!',
        description: 'A proposta foi executada com sucesso.'
      });
    } catch (error: any) {
      console.error('Execute error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao executar',
        description: error.message || 'Ocorreu um erro ao processar sua transação.'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, signer, toast]);

  // Get proposal state label
  const getStateLabel = (state: ProposalState): string => {
    return PROPOSAL_STATES[state] || 'Desconhecido';
  };

  // Check if user can vote
  const canVote = (proposal: OnchainProposal): boolean => {
    return proposal.state === ProposalState.Active && parseFloat(votingPower) > 0;
  };

  // Check if user can create proposals
  const canCreateProposal = (): boolean => {
    if (!params) return false;
    return parseFloat(votingPower) >= parseFloat(params.proposalThreshold);
  };

  return {
    proposals,
    params,
    votingPower,
    delegate,
    isLoading,
    isInitialized,
    createProposal,
    vote,
    delegateVotes,
    queueProposal,
    executeProposal,
    getStateLabel,
    canVote,
    canCreateProposal,
    refreshVotingPower: loadVotingPower,
    refreshDelegate: loadDelegate
  };
};
