import { useState, useEffect, useCallback } from 'react';
import { Connection, Transaction } from '@solana/web3.js';
import { marinadeStaking } from '@/services/solana/marinadeStaking';
import { jitoStaking } from '@/services/solana/jitoStaking';
import { useToast } from '@/hooks/use-toast';

const RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

export type StakingType = 'classic' | 'premium';

interface StakingBalances {
  classicBalance: number;
  premiumBalance: number;
  classicSolEquivalent: number;
  premiumSolEquivalent: number;
}

export const useSolanaStaking = (
  walletAddress: string | null,
  signTransaction: ((tx: Transaction) => Promise<Transaction>) | null
) => {
  const [balances, setBalances] = useState<StakingBalances>({
    classicBalance: 0, premiumBalance: 0,
    classicSolEquivalent: 0, premiumSolEquivalent: 0
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isDepositing, setIsDepositing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const { toast } = useToast();

  const connection = new Connection(RPC_URL, 'confirmed');

  const refreshBalances = useCallback(async () => {
    if (!walletAddress) return;
    setIsLoading(true);
    try {
      const [classic, premium] = await Promise.all([
        marinadeStaking.getBalance(connection, walletAddress),
        jitoStaking.getBalance(connection, walletAddress)
      ]);
      setBalances({
        classicBalance: classic.tokenBalance,
        premiumBalance: premium.tokenBalance,
        classicSolEquivalent: classic.solEquivalent,
        premiumSolEquivalent: premium.solEquivalent
      });
    } catch (error) {
      console.error('Error loading staking balances:', error);
    } finally {
      setIsLoading(false);
    }
  }, [walletAddress]);

  useEffect(() => {
    refreshBalances();
  }, [refreshBalances]);

  const deposit = useCallback(async (type: StakingType, amount: number) => {
    if (!walletAddress || !signTransaction) {
      toast({ variant: 'destructive', title: 'Carteira não conectada', description: 'Conecte sua carteira para depositar.' });
      return;
    }
    if (amount <= 0) {
      toast({ variant: 'destructive', title: 'Valor inválido', description: 'Digite um valor válido para depositar.' });
      return;
    }

    setIsDepositing(true);
    try {
      const service = type === 'classic' ? marinadeStaking : jitoStaking;
      const txId = await service.deposit(connection, signTransaction, walletAddress, amount);
      toast({
        title: 'Depósito realizado!',
        description: `${amount} SOL depositados com sucesso.`
      });
      await refreshBalances();
      return txId;
    } catch (error: any) {
      console.error('Deposit error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao depositar',
        description: error?.message || 'Não foi possível processar seu depósito.'
      });
      throw error;
    } finally {
      setIsDepositing(false);
    }
  }, [walletAddress, signTransaction, toast, refreshBalances]);

  const withdraw = useCallback(async (type: StakingType, amount: number) => {
    if (!walletAddress || !signTransaction) {
      toast({ variant: 'destructive', title: 'Carteira não conectada', description: 'Conecte sua carteira para resgatar.' });
      return;
    }
    if (amount <= 0) {
      toast({ variant: 'destructive', title: 'Valor inválido', description: 'Digite um valor válido para resgatar.' });
      return;
    }

    setIsWithdrawing(true);
    try {
      const service = type === 'classic' ? marinadeStaking : jitoStaking;
      const txId = await service.withdraw(connection, signTransaction, walletAddress, amount);
      toast({
        title: 'Resgate realizado!',
        description: `${amount} SOL resgatados com sucesso.`
      });
      await refreshBalances();
      return txId;
    } catch (error: any) {
      console.error('Withdraw error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao resgatar',
        description: error?.message || 'Não foi possível processar seu resgate.'
      });
      throw error;
    } finally {
      setIsWithdrawing(false);
    }
  }, [walletAddress, signTransaction, toast, refreshBalances]);

  return {
    ...balances,
    isLoading,
    isDepositing,
    isWithdrawing,
    deposit,
    withdraw,
    refreshBalances
  };
};
