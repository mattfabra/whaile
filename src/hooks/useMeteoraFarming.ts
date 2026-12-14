import { useState, useEffect, useCallback } from 'react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { withTimeoutFallback } from '@/utils/asyncTimeout';
import { subscribeToPortfolioUpdate } from '@/utils/portfolioEvents';
import {
  getPoolsInfoSkeleton,
  fetchPoolsIncremental,
  invalidatePoolsInfoCache,
  addLiquidity,
  removeLiquidity,
  getUserPositionValue,
  claimFees,
  FarmingPoolInfo,
  PoolKey,
  POOL_KEYS,
} from '@/services/solana/meteoraFarming';
import { uiT, uiTf } from '@/lib/i18n/messages';

export interface UserFarmingDeposit {
  id: string;
  pool: string;
  amountTokenA: number;
  amountTokenB: number;
  autoCompound: boolean;
  lastCompoundAt: string | null;
  pendingCompound: boolean;
  createdAt: string;
}

export interface PoolEarnings {
  tokenA: number;
  tokenB: number;
}

export const useMeteoraFarming = () => {
  const { address, signTransaction, isConnected, solBalance } = useUnifiedWallet();
  const REQUEST_TIMEOUT_MS = 8000;

  const [pools, setPools] = useState<FarmingPoolInfo[]>([]);
  const [userDeposits, setUserDeposits] = useState<UserFarmingDeposit[]>([]);
  const [autoCompoundSettings, setAutoCompoundSettings] = useState<Record<string, boolean>>({});
  const [poolEarnings, setPoolEarnings] = useState<Record<string, PoolEarnings | null>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isDepositing, setIsDepositing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [isCompounding, setIsCompounding] = useState(false);

  // Load pools info — incremental: skeleton first, per-pool RPC updates in parallel
  const loadPools = useCallback(async () => {
    try {
      setPools(getPoolsInfoSkeleton());
      await fetchPoolsIncremental((pool) => {
        setPools((prev) => {
          const idx = prev.findIndex((p) => p.key === pool.key);
          if (idx === -1) return [...prev, pool];
          const next = [...prev];
          next[idx] = pool;
          return next;
        });
      });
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
        pendingCompound: d.pending_compound || false,
        createdAt: d.created_at,
      }));

      setUserDeposits(deposits);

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

  // Load on-chain earnings for each pool the user has deposits in
  const loadEarnings = useCallback(async () => {
    if (!address) {
      setPoolEarnings({});
      return;
    }

    const entries = await Promise.all(
      POOL_KEYS.map(async (poolKey) => {
        const deposited = userDeposits.filter((d) => d.pool === poolKey);
        if (deposited.length === 0) return [poolKey, null] as const;

        try {
          const positionValue = await withTimeoutFallback(
            getUserPositionValue(address, poolKey),
            REQUEST_TIMEOUT_MS,
            null,
            `farming earnings ${poolKey}`
          );
          if (!positionValue) return [poolKey, null] as const;

          const totalDepositedA = deposited.reduce((s, d) => s + d.amountTokenA, 0);
          const totalDepositedB = deposited.reduce((s, d) => s + d.amountTokenB, 0);
          return [
            poolKey,
            {
              tokenA: Math.max(0, positionValue.totalTokenA - totalDepositedA),
              tokenB: Math.max(0, positionValue.totalTokenB - totalDepositedB),
            },
          ] as const;
        } catch (err) {
          console.warn(`[useMeteoraFarming] Failed to load earnings for ${poolKey}:`, err);
          return [poolKey, null] as const;
        }
      })
    );

    const earnings: Record<string, PoolEarnings | null> = {};
    for (const [k, v] of entries) earnings[k] = v;
    setPoolEarnings(earnings);
  }, [REQUEST_TIMEOUT_MS, address, userDeposits]);

  // Process pending auto-compounds client-side
  const processPendingCompounds = useCallback(async () => {
    if (!address || !signTransaction) return;

    const pendingDeposits = userDeposits.filter(d => d.pendingCompound);
    if (pendingDeposits.length === 0) return;

    setIsCompounding(true);
    toast.loading(uiT('meteora.toast.autoCompounding'), { id: 'auto-compound' });
    const processedPools = new Set<string>();

    try {
      for (const deposit of pendingDeposits) {
        if (processedPools.has(deposit.pool)) continue;
        processedPools.add(deposit.pool);

        const poolKey = deposit.pool as PoolKey;

        // Step 1: Claim fees from the pool
        const claimResult = await claimFees(signTransaction, address, poolKey);
        if (!claimResult.success) {
          console.warn(`[useMeteoraFarming] Failed to claim fees for ${poolKey}:`, claimResult.error);
          continue;
        }

        if (claimResult.claimedA <= 0 && claimResult.claimedB <= 0) {
          console.log(`[useMeteoraFarming] No fees to compound for ${poolKey}`);
        } else {
          // Step 2: Re-deposit claimed fees back into the pool
          const reDepositResult = await addLiquidity(
            signTransaction,
            address,
            poolKey,
            claimResult.claimedA,
            claimResult.claimedB
          );

          if (reDepositResult.success) {
            console.log(`[useMeteoraFarming] Auto-compound successful for ${poolKey}`);
            toast.success(uiTf('meteora.toast.autoCompoundPool', poolKey));
          }
        }

        // Step 3: Mark as processed in Supabase
        await supabase
          .from('farming_deposits')
          .update({ pending_compound: false, last_compound_at: new Date().toISOString() })
          .eq('wallet_address', address)
          .eq('pool', poolKey);
      }
    } catch (err) {
      console.error('[useMeteoraFarming] Auto-compound error:', err);
      toast.dismiss('auto-compound');
    } finally {
      setIsCompounding(false);
      toast.success(uiT('meteora.toast.yieldReinvested'), { id: 'auto-compound' });
      await loadUserDeposits();
    }
  }, [address, signTransaction, userDeposits, loadUserDeposits]);

  // Load all data — non-blocking: skeleton renders immediately
  const loadData = useCallback(async () => {
    setIsLoading(false); // skeleton paints instantly via loadPools
    await Promise.all([loadPools(), loadUserDeposits()]);
  }, [loadPools, loadUserDeposits]);

  const refreshData = useCallback(async () => {
    invalidatePoolsInfoCache();
    await loadData();
  }, [loadData]);

  // Refresh on any portfolio-updated event (swap/staking/liquidity/RWA/lending)
  useEffect(() => {
    if (!address) return;
    return subscribeToPortfolioUpdate(() => { void refreshData(); });
  }, [address, refreshData]);

  // Load earnings after deposits are loaded
  useEffect(() => {
    if (userDeposits.length > 0 && address) {
      loadEarnings();
    }
  }, [userDeposits, address, loadEarnings]);

  // Process pending compounds when user opens the app
  useEffect(() => {
    if (userDeposits.some(d => d.pendingCompound) && signTransaction) {
      processPendingCompounds();
    }
  }, [userDeposits, signTransaction, processPendingCompounds]);

  // Deposit
  const deposit = useCallback(async (poolKey: PoolKey, amountA: number, amountB: number) => {
    if (!address || !signTransaction) {
      toast.error(uiT('toast.connectWalletFirst'));
      return false;
    }

    setIsDepositing(true);
    try {
      const result = await addLiquidity(signTransaction, address, poolKey, amountA, amountB);
      if (!result.success) {
        toast.error(result.error || uiT('meteora.toast.depositFail'));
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

      toast.success(uiT('meteora.toast.depositSuccess'));
      await loadUserDeposits();
      return true;
    } catch (err: any) {
      console.error('[useMeteoraFarming] Deposit error:', err);
      toast.error(uiT('meteora.toast.depositFail'));
      return false;
    } finally {
      setIsDepositing(false);
    }
  }, [address, signTransaction, autoCompoundSettings, loadUserDeposits]);

  // Withdraw
  const withdraw = useCallback(async (poolKey: PoolKey) => {
    if (!address || !signTransaction) {
      toast.error(uiT('toast.connectWalletFirst'));
      return false;
    }

    setIsWithdrawing(true);
    try {
      const result = await removeLiquidity(signTransaction, address, poolKey);
      if (!result.success) {
        // Se não existe posição on-chain, o registro no DB é órfão — limpar automaticamente.
        const errMsg = (result.error || '').toLowerCase();
        const isOrphan = errMsg.includes('nenhuma posição') || errMsg.includes('no position') || errMsg.includes('not found');
        if (isOrphan) {
          await supabase
            .from('farming_deposits')
            .delete()
            .eq('wallet_address', address)
            .eq('pool', poolKey);
          toast.success(uiT('meteora.toast.orphanRemoved'));
          await loadUserDeposits();
          return true;
        }
        toast.error(result.error || uiT('meteora.toast.redeemFail'));
        return false;
      }

      toast.success(uiT('meteora.toast.redeemSuccess'));
      setUserDeposits((prev) => prev.filter((d: any) => d.pool !== poolKey));
      window.dispatchEvent(new CustomEvent('positions-updated', { detail: { source: 'farming-withdraw' } }));
      await loadUserDeposits();
      return true;
    } catch (err) {
      console.error('[useMeteoraFarming] Withdraw error:', err);
      toast.error(uiT('meteora.toast.redeemFail'));
      return false;
    } finally {
      setIsWithdrawing(false);
    }

  }, [address, signTransaction, loadUserDeposits]);

  // Toggle auto-compound
  const toggleAutoCompound = useCallback(async (poolKey: PoolKey, enabled: boolean) => {
    if (!address) return;

    try {
      const { error } = await supabase
        .from('farming_deposits')
        .update({ auto_compound: enabled })
        .eq('wallet_address', address)
        .eq('pool', poolKey);

      if (error) throw error;

      setAutoCompoundSettings(prev => ({ ...prev, [poolKey]: enabled }));
      toast.success(enabled ? uiT('meteora.toast.autoOn') : uiT('meteora.toast.autoOff'));
    } catch (err) {
      console.error('[useMeteoraFarming] Toggle auto-compound error:', err);
      toast.error(uiT('meteora.toast.configError'));
    }
  }, [address]);

  // Claim only the accrued fees (rendimento) without unwinding the position
  const claimOnly = useCallback(async (poolKey: PoolKey) => {
    if (!address || !signTransaction) {
      toast.error(uiT('toast.connectWalletFirst'));
      return false;
    }

    setIsClaiming(true);
    const toastId = `claim-${poolKey}`;
    toast.loading(uiT('meteora.toast.claiming'), { id: toastId });
    try {
      const result = await claimFees(signTransaction, address, poolKey);
      if (!result.success) {
        toast.error(result.error || uiT('meteora.toast.claimFail'), { id: toastId });
        return false;
      }
      if (result.claimedA <= 0 && result.claimedB <= 0) {
        toast.info(uiT('meteora.toast.noYield'), { id: toastId });
        return false;
      }
      toast.success(
        uiTf('meteora.toast.yieldCredited', result.claimedA.toFixed(4), result.claimedB.toFixed(2)),
        { id: toastId, duration: 6000 },
      );
      await loadUserDeposits();
      return true;
    } catch (err) {
      console.error('[useMeteoraFarming] Claim only error:', err);
      toast.error(uiT('meteora.toast.claimFail'), { id: toastId });
      return false;
    } finally {
      setIsClaiming(false);
    }
  }, [address, signTransaction, loadUserDeposits]);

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
    poolEarnings,
    solBalance,
    isLoading,
    isDepositing,
    isWithdrawing,
    isClaiming,
    isCompounding,
    deposit,
    withdraw,
    claimOnly,
    toggleAutoCompound,
    getPoolDeposit,
    refreshData,
  };
};
