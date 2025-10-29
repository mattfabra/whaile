import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { stakingContractService } from '@/services/contracts/stakingContractService';
import { getContractAddresses } from '@/config/contractAddresses';
import { useToast } from '@/hooks/use-toast';

export interface OnchainStakingPosition {
  id: number;
  amount: string;
  stakedAt: number;
  unlockAt: number;
  pendingRewards: string;
  multiplier: number;
  apy: number;
  lockPeriodDays: number;
}

export interface LockPeriod {
  id: number;
  days: number;
  multiplier: number;
  apy: number;
  label: string;
}

const LOCK_PERIODS: LockPeriod[] = [
  { id: 0, days: 30, multiplier: 1.1, apy: 10, label: '30 dias' },
  { id: 1, days: 90, multiplier: 1.25, apy: 15, label: '90 dias' },
  { id: 2, days: 180, multiplier: 1.5, apy: 25, label: '180 dias' },
  { id: 3, days: 365, multiplier: 2.0, apy: 40, label: '365 dias' }
];

export const useOnchainStaking = (
  provider?: ethers.Provider,
  signer?: ethers.Signer,
  address?: string,
  chainId?: number
) => {
  const [positions, setPositions] = useState<OnchainStakingPosition[]>([]);
  const [totalStaked, setTotalStaked] = useState<string>('0');
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const { toast } = useToast();

  // Initialize contract service
  useEffect(() => {
    if (provider && chainId) {
      const contracts = getContractAddresses(chainId);
      if (contracts?.WhaileStaking && contracts.WhaileStaking !== '') {
        stakingContractService.initialize(provider, signer, contracts.WhaileStaking);
        setIsInitialized(true);
      } else {
        setIsInitialized(false);
        console.warn('Staking contract not deployed on this network');
      }
    }
  }, [provider, signer, chainId]);

  // Load user positions
  const loadPositions = useCallback(async () => {
    if (!isInitialized || !address) return;

    setIsLoading(true);
    try {
      const stakes = await stakingContractService.getAllUserStakes(address);
      
      const positionsWithDetails: OnchainStakingPosition[] = await Promise.all(
        stakes.map(async (stake, index) => {
          const stakedDuration = Math.floor((Date.now() / 1000 - stake.stakedAt) / 86400);
          const lockDuration = Math.floor((stake.unlockAt - stake.stakedAt) / 86400);
          const lockPeriod = LOCK_PERIODS.find(p => 
            Math.abs(p.days - lockDuration) <= 1
          ) || LOCK_PERIODS[0];

          return {
            id: index,
            amount: stake.amount,
            stakedAt: stake.stakedAt,
            unlockAt: stake.unlockAt,
            pendingRewards: stake.pendingRewards,
            multiplier: stake.multiplier / 100,
            apy: lockPeriod.apy,
            lockPeriodDays: lockDuration
          };
        })
      );

      setPositions(positionsWithDetails);

      // Calculate total staked
      const total = positionsWithDetails.reduce(
        (sum, pos) => sum + parseFloat(pos.amount),
        0
      );
      setTotalStaked(total.toFixed(6));
    } catch (error) {
      console.error('Error loading positions:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao carregar posições',
        description: 'Não foi possível carregar suas posições de staking.'
      });
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, address, toast]);

  useEffect(() => {
    loadPositions();
  }, [loadPositions]);

  // Stake tokens
  const stake = useCallback(async (amount: string, lockPeriodId: number) => {
    if (!isInitialized || !signer) {
      throw new Error('Wallet not connected');
    }

    try {
      setIsLoading(true);
      const tx = await stakingContractService.stake(amount, lockPeriodId);
      
      toast({
        title: 'Transação enviada',
        description: 'Aguardando confirmação...'
      });

      await tx.wait();
      
      toast({
        title: 'Staking realizado!',
        description: `${amount} WHAI foram colocados em staking.`
      });

      await loadPositions();
    } catch (error: any) {
      console.error('Stake error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao fazer staking',
        description: error.message || 'Ocorreu um erro ao processar sua transação.'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, signer, toast, loadPositions]);

  // Unstake tokens
  const unstake = useCallback(async (positionId: number) => {
    if (!isInitialized || !signer) {
      throw new Error('Wallet not connected');
    }

    try {
      setIsLoading(true);
      const tx = await stakingContractService.unstake(positionId);
      
      toast({
        title: 'Transação enviada',
        description: 'Aguardando confirmação...'
      });

      await tx.wait();
      
      toast({
        title: 'Unstake realizado!',
        description: 'Seus tokens e rewards foram enviados para sua carteira.'
      });

      await loadPositions();
    } catch (error: any) {
      console.error('Unstake error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao fazer unstake',
        description: error.message || 'Ocorreu um erro ao processar sua transação.'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, signer, toast, loadPositions]);

  // Claim rewards
  const claimRewards = useCallback(async (positionId: number) => {
    if (!isInitialized || !signer) {
      throw new Error('Wallet not connected');
    }

    try {
      setIsLoading(true);
      const tx = await stakingContractService.claimRewards(positionId);
      
      toast({
        title: 'Transação enviada',
        description: 'Aguardando confirmação...'
      });

      await tx.wait();
      
      toast({
        title: 'Rewards coletados!',
        description: 'Seus rewards foram enviados para sua carteira.'
      });

      await loadPositions();
    } catch (error: any) {
      console.error('Claim error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao coletar rewards',
        description: error.message || 'Ocorreu um erro ao processar sua transação.'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, signer, toast, loadPositions]);

  // Emergency withdraw
  const emergencyWithdraw = useCallback(async (positionId: number) => {
    if (!isInitialized || !signer) {
      throw new Error('Wallet not connected');
    }

    try {
      setIsLoading(true);
      const tx = await stakingContractService.emergencyWithdraw(positionId);
      
      toast({
        title: 'Transação enviada',
        description: 'Aguardando confirmação...'
      });

      await tx.wait();
      
      toast({
        title: 'Retirada de emergência realizada',
        description: 'Seus tokens foram retirados (com penalidade de 10%).'
      });

      await loadPositions();
    } catch (error: any) {
      console.error('Emergency withdraw error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro na retirada',
        description: error.message || 'Ocorreu um erro ao processar sua transação.'
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, signer, toast, loadPositions]);

  // Estimate rewards
  const estimateRewards = useCallback(async (amount: string, lockPeriodId: number, days: number) => {
    if (!isInitialized) return '0';
    
    try {
      return await stakingContractService.estimateRewards(amount, lockPeriodId, days);
    } catch (error) {
      console.error('Error estimating rewards:', error);
      return '0';
    }
  }, [isInitialized]);

  return {
    positions,
    totalStaked,
    isLoading,
    isInitialized,
    lockPeriods: LOCK_PERIODS,
    stake,
    unstake,
    claimRewards,
    emergencyWithdraw,
    estimateRewards,
    refreshPositions: loadPositions
  };
};
