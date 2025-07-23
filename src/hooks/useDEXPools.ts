import { useState, useEffect } from 'react';
import { LiquidityPool } from '@/types/contracts';
import { poolService } from '@/services/dex/poolService';

export const useDEXPools = () => {
  const [pools, setPools] = useState<LiquidityPool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPools = async () => {
    try {
      setLoading(true);
      setError(null);
      const poolsData = await poolService.getAllPools();
      setPools(poolsData);
    } catch (err) {
      console.error('Error loading pools:', err);
      setError('Failed to load pools');
    } finally {
      setLoading(false);
    }
  };

  const addLiquidity = async (
    poolId: string,
    token0Amount: string,
    token1Amount: string
  ) => {
    const result = await poolService.addLiquidity(poolId, token0Amount, token1Amount);
    if (result.success) {
      await loadPools(); // Refresh pools after adding liquidity
    }
    return result;
  };

  const removeLiquidity = async (poolId: string, lpTokens: string) => {
    const result = await poolService.removeLiquidity(poolId, lpTokens);
    if (result.success) {
      await loadPools(); // Refresh pools after removing liquidity
    }
    return result;
  };

  const getPoolByTokens = async (token0: string, token1: string) => {
    return await poolService.getPoolByTokens(token0, token1);
  };

  useEffect(() => {
    loadPools();
  }, []);

  return {
    pools,
    loading,
    error,
    loadPools,
    addLiquidity,
    removeLiquidity,
    getPoolByTokens
  };
};