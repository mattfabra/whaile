import { useState, useEffect, useCallback } from 'react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  getPoolsInfo,
  addLiquidity,
  removeLiquidity,
  FarmingPoolInfo,
  PoolKey,
  POOL_KEYS,
} from '@/services/solana/meteoraFarming';

export interface UserFarmingDeposit {
  id: string;
  pool: string;
  amountTokenA: number;
  amountTokenB: number;
  autoCompound: boolean;
  lastCompoundAt: string | null;
  createdAt: string;
}

export const useMeteoraFarming = () => {
  const { address, signTransaction, isConnected } = useUnifiedWallet();

  const [pools, setPools] = useState<FarmingPoolInfo[]>([]);
  const [userDeposits, setUserDeposits] = useState<UserFarmingDeposit[]>([]);
  const [autoCompoundSettings, setAutoCompoundSettings] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isDepositing, setIsDepositing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  // Load pools info
  const loadPools = useCallback(async () => {
    try {
      const poolsData = await getPoolsInfo();
      setPools(poolsData);
    } catch (err) {
      console.error('[useMeteoraFarming] Error loading pools:', err);
    }
  }, []);

  // Load user deposits from Supabase
  const loadUserDeposits = useCallback(async () => {
    if (!address) {
      setUserDeposits([]);
      setAutoCompoundSettings({});
      return;
    }

    try {
      const { data, error } = await supabase
        .from('farming_deposits')
        .select('*')
        .eq('wallet_address', address)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const deposits: UserFarmingDeposit[] = (data || []).map((d: any) => ({
        id: d.id,
        pool: d.pool,
        amountTokenA: Number(d.amount_token_a),
        amountTokenB: Number(d.amount_token_b),
        autoCompound: d.auto_compound,
        lastCompoundAt: d.last_compound_at,
        createdAt: d.created_at,
      }));

      setUserDeposits(deposits);

      // Build auto-compound settings map (latest per pool)
      const settings: Record<string, boolean> = {};
      for (const pool of POOL_KEYS) {
        const poolDeposits = deposits.filter(d => d.pool === pool);
        if (poolDeposits.length > 0) {
          settings[pool] = poolDeposits[0].autoCompound;
        }
      }
      setAutoCompoundSettings(settings);
    } catch (err) {
      console.error('[useMeteoraFarming] Error loading deposits:', err);
    }
  }, [address]);

  // Load all data
  const loadData = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([loadPools(), loadUserDeposits()]);
    setIsLoading(false);
  }, [loadPools, loadUserDeposits]);

  // Deposit
  const deposit = useCallback(async (poolKey: PoolKey, amountA: number, amountB: number) => {
    if (!address || !signTransaction) {
      toast.error('Conecte sua carteira primeiro');
      return false;
    }

    setIsDepositing(true);
    try {
      const result = await addLiquidity(signTransaction, address, poolKey, amountA, amountB);
      if (!result.success) {
        toast.error(result.error || 'Falha ao depositar');
        return false;
      }

      // Save to Supabase
      const { error } = await supabase
        .from('farming_deposits')
        .insert({
          wallet_address: address,
          pool: poolKey,
          amount_token_a: amountA,
          amount_token_b: amountB,
          auto_compound: autoCompoundSettings[poolKey] || false,
        });

      if (error) throw error;

      toast.success('Depósito realizado com sucesso!');
      await loadUserDeposits();
      return true;
    } catch (err: any) {
      console.error('[useMeteoraFarming] Deposit error:', err);
      toast.error('Falha ao depositar');
      return false;
    } finally {
      setIsDepositing(false);
    }
  }, [address, signTransaction, autoCompoundSettings, loadUserDeposits]);

  // Withdraw
  const withdraw = useCallback(async (poolKey: PoolKey) => {
    if (!address || !signTransaction) {
      toast.error('Conecte sua carteira primeiro');
      return false;
    }

    setIsWithdrawing(true);
    try {
      const result = await removeLiquidity(signTransaction, address, poolKey);
      if (!result.success) {
        toast.error(result.error || 'Falha ao resgatar');
        return false;
      }

      toast.success('Resgate realizado com sucesso!');
      await loadUserDeposits();
      return true;
    } catch (err) {
      console.error('[useMeteoraFarming] Withdraw error:', err);
      toast.error('Falha ao resgatar');
      return false;
    } finally {
      setIsWithdrawing(false);
    }
  }, [address, signTransaction, loadUserDeposits]);

  // Toggle auto-compound
  const toggleAutoCompound = useCallback(async (poolKey: PoolKey, enabled: boolean) => {
    if (!address) return;

    try {
      // Update all deposits for this pool
      const { error } = await supabase
        .from('farming_deposits')
        .update({ auto_compound: enabled })
        .eq('wallet_address', address)
        .eq('pool', poolKey);

      if (error) throw error;

      setAutoCompoundSettings(prev => ({ ...prev, [poolKey]: enabled }));
      toast.success(enabled ? 'Reinvestimento automático ativado' : 'Reinvestimento automático desativado');
    } catch (err) {
      console.error('[useMeteoraFarming] Toggle auto-compound error:', err);
      toast.error('Erro ao atualizar configuração');
    }
  }, [address]);

  // Get aggregated deposit for a pool
  const getPoolDeposit = useCallback((poolKey: string) => {
    const poolDeposits = userDeposits.filter(d => d.pool === poolKey);
    if (poolDeposits.length === 0) return null;

    const totalA = poolDeposits.reduce((sum, d) => sum + d.amountTokenA, 0);
    const totalB = poolDeposits.reduce((sum, d) => sum + d.amountTokenB, 0);
    const lastCompound = poolDeposits.find(d => d.lastCompoundAt)?.lastCompoundAt || null;

    return { totalA, totalB, lastCompoundAt: lastCompound };
  }, [userDeposits]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    pools,
    userDeposits,
    autoCompoundSettings,
    isLoading,
    isDepositing,
    isWithdrawing,
    deposit,
    withdraw,
    toggleAutoCompound,
    getPoolDeposit,
    refreshData: loadData,
  };
};
