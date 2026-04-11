import { useState, useEffect, useCallback } from 'react';
import { Connection, VersionedTransaction } from '@solana/web3.js';
import { classicStaking } from '@/services/solana/classicStaking';
import { jitoStaking } from '@/services/solana/jitoStaking';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

export type StakingType = 'classic' | 'premium';

interface StakingBalances {
  classicBalance: number;
  premiumBalance: number;
  classicSolEquivalent: number;
  premiumSolEquivalent: number;
  classicEarnings: number | null;
  premiumEarnings: number | null;
}

// Supabase helpers for deposit tracking
const getStoredDeposit = async (walletAddress: string, type: StakingType): Promise<number | null> => {
  try {
    const { data, error } = await supabase
      .from('staking_deposits')
      .select('amount_sol')
      .eq('wallet_address', walletAddress)
      .eq('type', type);

    if (error || !data || data.length === 0) return null;
    const total = data.reduce((sum, row) => sum + Number(row.amount_sol), 0);
    return total > 0 ? total : null;
  } catch {
    return null;
  }
};

const addStoredDeposit = async (
  walletAddress: string,
  type: StakingType,
  amount: number,
  exchangeRate: number
) => {
  await supabase.from('staking_deposits').insert({
    wallet_address: walletAddress,
    type,
    amount_sol: amount,
    exchange_rate: exchangeRate,
  });
};

const subtractStoredDeposit = async (walletAddress: string, type: StakingType, amount: number) => {
  // Insert a negative record to track withdrawals
  await supabase.from('staking_deposits').insert({
    wallet_address: walletAddress,
    type,
    amount_sol: -amount,
    exchange_rate: 1, // not relevant for withdrawals
  });
};

export const useSolanaStaking = (
  walletAddress: string | null,
  signTransaction: ((tx: VersionedTransaction) => Promise<VersionedTransaction>) | null
) => {
  const [balances, setBalances] = useState<StakingBalances>({
    classicBalance: 0, premiumBalance: 0,
    classicSolEquivalent: 0, premiumSolEquivalent: 0,
    classicEarnings: null, premiumEarnings: null
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isDepositing, setIsDepositing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const { toast } = useToast();

  const connection = new Connection(RPC_URL, 'confirmed');

  const calculateEarnings = useCallback(async (solEquivalent: number, type: StakingType): Promise<number | null> => {
    if (!walletAddress || solEquivalent <= 0) return null;
    const deposited = await getStoredDeposit(walletAddress, type);
    if (deposited === null) return null;
    return solEquivalent - deposited;
  }, [walletAddress]);

  const refreshBalances = useCallback(async () => {
    if (!walletAddress) return;
    setIsLoading(true);
    try {
      const [classic, premium] = await Promise.all([
        classicStaking.getBalance(connection, walletAddress),
        jitoStaking.getBalance(connection, walletAddress)
      ]);
      const [classicEarnings, premiumEarnings] = await Promise.all([
        calculateEarnings(classic.solEquivalent, 'classic'),
        calculateEarnings(premium.solEquivalent, 'premium')
      ]);
      setBalances({
        classicBalance: classic.tokenBalance,
        premiumBalance: premium.tokenBalance,
        classicSolEquivalent: classic.solEquivalent,
        premiumSolEquivalent: premium.solEquivalent,
        classicEarnings,
        premiumEarnings
      });
    } catch (error) {
      console.error('Error loading staking balances:', error);
    } finally {
      setIsLoading(false);
    }
  }, [walletAddress, calculateEarnings]);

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
      const service = type === 'classic' ? classicStaking : jitoStaking;
      const exchangeRate = await service.getExchangeRate(connection);
      const txId = await service.deposit(connection, signTransaction, walletAddress, amount);
      // Track deposit in Supabase
      await addStoredDeposit(walletAddress, type, amount, exchangeRate);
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
      const service = type === 'classic' ? classicStaking : jitoStaking;
      const txId = await service.withdraw(connection, signTransaction, walletAddress, amount);
      // Track withdrawal in Supabase
      await subtractStoredDeposit(walletAddress, type, amount);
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
