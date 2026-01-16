/**
 * Hook for checking WETH/WHAI pool existence and reserves
 */

import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { getWETHWHAIPoolInfo, getTotalPairs, PoolInfo } from '@/services/dex/poolCreator';

export interface UseLiquidityCheckerResult {
  poolExists: boolean | null;
  poolAddress: string | null;
  reserves: {
    weth: string;
    whai: string;
  } | null;
  totalSupply: string | null;
  totalPairs: number;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  canSwap: (tokenIn: string, tokenOut: string, amountIn: string) => Promise<{ possible: boolean; reason: string }>;
}

export function useLiquidityChecker(): UseLiquidityCheckerResult {
  const { signer, chainId, isConnected } = useUnifiedWallet();
  
  const [poolInfo, setPoolInfo] = useState<PoolInfo | null>(null);
  const [totalPairs, setTotalPairs] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkPool = useCallback(async () => {
    if (!signer?.provider || !chainId) return;

    setIsLoading(true);
    setError(null);

    try {
      const [info, pairs] = await Promise.all([
        getWETHWHAIPoolInfo(signer.provider, chainId),
        getTotalPairs(signer.provider, chainId)
      ]);

      setPoolInfo(info);
      setTotalPairs(pairs);
      
      console.log('🏊 [LIQUIDITY CHECK]', {
        poolExists: info.exists,
        address: info.address,
        reserves: info.reserves,
        totalPairs: pairs
      });
    } catch (err: any) {
      console.error('Error checking liquidity:', err);
      setError(err.message || 'Failed to check liquidity');
    } finally {
      setIsLoading(false);
    }
  }, [signer, chainId]);

  useEffect(() => {
    if (isConnected) {
      checkPool();
    }
  }, [isConnected, checkPool]);

  // Listen for pool creation events
  useEffect(() => {
    const handlePoolCreated = () => {
      console.log('🏊 [LIQUIDITY] Pool created event, refreshing...');
      setTimeout(checkPool, 2000);
    };

    window.addEventListener('pool-created', handlePoolCreated);
    window.addEventListener('liquidity-added', handlePoolCreated);

    return () => {
      window.removeEventListener('pool-created', handlePoolCreated);
      window.removeEventListener('liquidity-added', handlePoolCreated);
    };
  }, [checkPool]);

  const canSwap = useCallback(async (
    tokenIn: string, 
    tokenOut: string, 
    amountIn: string
  ): Promise<{ possible: boolean; reason: string }> => {
    // Check if pool exists
    if (!poolInfo?.exists) {
      return { 
        possible: false, 
        reason: 'Pool WETH/WHAI não existe. Crie o pool primeiro.' 
      };
    }

    // Check if reserves are sufficient
    if (!poolInfo.reserves) {
      return { 
        possible: false, 
        reason: 'Não foi possível verificar as reservas do pool.' 
      };
    }

    const wethReserve = parseFloat(poolInfo.reserves.weth);
    const whaiReserve = parseFloat(poolInfo.reserves.whai);
    const amount = parseFloat(amountIn);

    if (wethReserve === 0 || whaiReserve === 0) {
      return { 
        possible: false, 
        reason: 'Pool sem liquidez. Adicione liquidez primeiro.' 
      };
    }

    // Check price impact (max 10% of reserves)
    const normalizedTokenIn = tokenIn.toUpperCase();
    const maxImpact = 0.1; // 10%

    if (normalizedTokenIn === 'ETH' || normalizedTokenIn === 'WETH') {
      if (amount > wethReserve * maxImpact) {
        return { 
          possible: false, 
          reason: `Impacto no preço muito alto. Máximo: ${(wethReserve * maxImpact).toFixed(4)} ETH` 
        };
      }
    } else if (normalizedTokenIn === 'WHAI') {
      if (amount > whaiReserve * maxImpact) {
        return { 
          possible: false, 
          reason: `Impacto no preço muito alto. Máximo: ${(whaiReserve * maxImpact).toFixed(4)} WHAI` 
        };
      }
    }

    return { possible: true, reason: 'OK' };
  }, [poolInfo]);

  return {
    poolExists: poolInfo?.exists ?? null,
    poolAddress: poolInfo?.address ?? null,
    reserves: poolInfo?.reserves ?? null,
    totalSupply: poolInfo?.totalSupply ?? null,
    totalPairs,
    isLoading,
    error,
    refresh: checkPool,
    canSwap
  };
}
