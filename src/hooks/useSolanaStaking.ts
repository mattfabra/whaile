import { useState, useEffect, useCallback, useMemo } from 'react';
import { Connection, VersionedTransaction } from '@solana/web3.js';
import { classicStaking } from '@/services/solana/classicStaking';
import { jitoStaking } from '@/services/solana/jitoStaking';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';

const RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

const JITOSOL_MINT = 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn';
const BSOL_MINT = 'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1';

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
  signTransaction: ((tx: VersionedTransaction) => Promise<VersionedTransaction>) | null,
  signAndSendTransaction?: ((tx: VersionedTransaction) => Promise<string>) | null
) => {
  const { tokens } = useUnifiedWallet();
  const [balances, setBalances] = useState<StakingBalances>({
    classicBalance: 0, premiumBalance: 0,
    classicSolEquivalent: 0, premiumSolEquivalent: 0,
    classicEarnings: null, premiumEarnings: null
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isDepositing, setIsDepositing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const { toast } = useToast();

  const connection = useMemo(() => new Connection(RPC_URL, 'confirmed'), []);

  // Read LST balances from UnifiedWalletContext (same source as My Wallet)
  // This guarantees parity: if it shows in My Wallet, it shows here.
  const contextJitoBalance = useMemo(
    () => tokens.find(t => t.mint === JITOSOL_MINT)?.amount ?? 0,
    [tokens]
  );
  const contextBsolBalance = useMemo(
    () => tokens.find(t => t.mint === BSOL_MINT)?.amount ?? 0,
    [tokens]
  );

  const calculateEarnings = useCallback(async (solEquivalent: number, type: StakingType): Promise<number | null> => {
    if (!walletAddress || solEquivalent <= 0) return null;
    const deposited = await getStoredDeposit(walletAddress, type);
    if (deposited === null) return null;
    return solEquivalent - deposited;
  }, [walletAddress]);

  const refreshBalances = useCallback(async () => {
    if (!walletAddress) return;
    setIsLoading(true);
    // Safety timeout: never let isLoading stay true forever (e.g. RPC hang)
    const safetyTimer = setTimeout(() => setIsLoading(false), 8000);
    try {
      // Primary source: UnifiedWalletContext tokens (matches My Wallet)
      // Fallback source: direct RPC via service (in case context hasn't loaded yet)
      const [classicRpc, premiumRpc] = await Promise.all([
        classicStaking.getBalance(connection, walletAddress).catch(() => ({ tokenBalance: 0, solEquivalent: 0 })),
        jitoStaking.getBalance(connection, walletAddress).catch(() => ({ tokenBalance: 0, solEquivalent: 0 })),
      ]);

      // Use the maximum of context vs RPC (context is more reliable since My Wallet uses it)
      const classicTokenBalance = Math.max(contextBsolBalance, classicRpc.tokenBalance);
      const premiumTokenBalance = Math.max(contextJitoBalance, premiumRpc.tokenBalance);

      // Get current exchange rates for SOL equivalent
      const [classicRate, premiumRate] = await Promise.all([
        classicStaking.getExchangeRate(connection).catch(() => 1.02),
        jitoStaking.getExchangeRate(connection).catch(() => 1.03),
      ]);

      const classicSolEquivalent = classicTokenBalance * classicRate;
      const premiumSolEquivalent = premiumTokenBalance * premiumRate;

      const [classicEarnings, premiumEarnings] = await Promise.all([
        calculateEarnings(classicSolEquivalent, 'classic'),
        calculateEarnings(premiumSolEquivalent, 'premium')
      ]);

      console.log('[useSolanaStaking] balances', {
        classicTokenBalance, premiumTokenBalance,
        classicSolEquivalent, premiumSolEquivalent,
        contextJitoBalance, contextBsolBalance,
        premiumSource: premiumTokenBalance === contextJitoBalance ? 'context' : 'rpc',
      });

      setBalances({
        classicBalance: classicTokenBalance,
        premiumBalance: premiumTokenBalance,
        classicSolEquivalent,
        premiumSolEquivalent,
        classicEarnings,
        premiumEarnings
      });
    } catch (error) {
      console.error('Error loading staking balances:', error);
    } finally {
      clearTimeout(safetyTimer);
      setIsLoading(false);
    }
  }, [walletAddress, calculateEarnings, connection, contextBsolBalance, contextJitoBalance]);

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
  }, [walletAddress, signTransaction, toast, refreshBalances, connection]);

  const withdraw = useCallback(async (type: StakingType, amount: number, tokenAmount?: number) => {
    if (!walletAddress || !signTransaction) {
      toast({ variant: 'destructive', title: 'Carteira não conectada', description: 'Conecte sua carteira para resgatar.' });
      return;
    }
    if (amount <= 0 && (!tokenAmount || tokenAmount <= 0)) {
      toast({ variant: 'destructive', title: 'Valor inválido', description: 'Digite um valor válido para resgatar.' });
      return;
    }

    setIsWithdrawing(true);
    try {
      const service = type === 'classic' ? classicStaking : jitoStaking;
      const txId = await service.withdraw(
        connection,
        signTransaction,
        walletAddress,
        amount,
        signAndSendTransaction || undefined,
        tokenAmount
      );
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
  }, [walletAddress, signTransaction, signAndSendTransaction, toast, refreshBalances, connection]);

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
