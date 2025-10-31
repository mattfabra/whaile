import { useState, useEffect, useCallback } from 'react';
import { useNetwork } from '@/contexts/NetworkContext';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { multiChainPriceService, MultiChainPrice } from '@/services/multichain/multiChainPriceService';
import { multiChainLiquidityService, AggregatedLiquidity } from '@/services/multichain/multiChainLiquidityService';
import { crossChainBridgeService, BridgeQuote } from '@/services/multichain/crossChainBridgeService';

export function useMultiChain() {
  const { currentNetworkKey, switchNetwork, allNetworks } = useNetwork();
  const { signer, address, isConnected } = useUnifiedWallet();
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Get multi-chain price data
   */
  const getMultiChainPrice = useCallback(async (token: string): Promise<MultiChainPrice | null> => {
    if (!isConnected) {
      setError('Wallet not connected');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const price = await multiChainPriceService.getMultiChainPrice(token);
      return price;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch multi-chain prices';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [isConnected]);

  /**
   * Compare prices across chains
   */
  const comparePrices = useCallback(async (token: string) => {
    if (!isConnected) {
      setError('Wallet not connected');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const comparison = await multiChainPriceService.comparePrices(token);
      return comparison;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to compare prices';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [isConnected]);

  /**
   * Get aggregated liquidity across chains
   */
  const getAggregatedLiquidity = useCallback(async (
    token0: string,
    token1: string
  ): Promise<AggregatedLiquidity | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const liquidity = await multiChainLiquidityService.getAggregatedLiquidity(token0, token1);
      return liquidity;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch liquidity';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Find optimal swap route
   */
  const findOptimalRoute = useCallback(async (
    tokenIn: string,
    tokenOut: string,
    amountIn: string
  ) => {
    setIsLoading(true);
    setError(null);

    try {
      const route = await multiChainLiquidityService.findOptimalRoute(
        tokenIn,
        tokenOut,
        amountIn
      );
      return route;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to find optimal route';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Get bridge quote
   */
  const getBridgeQuote = useCallback(async (
    fromChain: number,
    toChain: number,
    token: string,
    amount: string
  ): Promise<BridgeQuote | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const quote = await crossChainBridgeService.getQuote(
        fromChain,
        toChain,
        token,
        amount
      );
      return quote;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to get bridge quote';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Execute bridge transaction
   */
  const executeBridge = useCallback(async (quote: BridgeQuote) => {
    if (!signer) {
      setError('Wallet not connected');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const transaction = await crossChainBridgeService.executeBridge(quote, signer);
      return transaction;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to execute bridge';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [signer]);

  /**
   * Auto-switch to optimal network
   */
  const switchToOptimalNetwork = useCallback(async (token: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const execution = await multiChainPriceService.getBestExecution(token, '1', 'buy');
      const networkKey = getNetworkKeyFromChainId(execution.chainId);
      
      if (networkKey) {
        const success = await switchNetwork(networkKey);
        if (success) {
          return execution;
        }
      }
      
      throw new Error('Failed to switch network');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to switch network';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [switchNetwork]);

  /**
   * Get liquidity recommendations
   */
  const getRecommendations = useCallback(async (token0: string, token1: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const recommendations = await multiChainLiquidityService.getRecommendations(token0, token1);
      return recommendations;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to get recommendations';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    // State
    isLoading,
    error,
    currentNetworkKey,
    allNetworks,
    isConnected,
    
    // Price functions
    getMultiChainPrice,
    comparePrices,
    
    // Liquidity functions
    getAggregatedLiquidity,
    findOptimalRoute,
    getRecommendations,
    
    // Bridge functions
    getBridgeQuote,
    executeBridge,
    
    // Network functions
    switchToOptimalNetwork,
    switchNetwork
  };
}

function getNetworkKeyFromChainId(chainId: number): string | null {
  const map: Record<number, string> = {
    1: 'ethereum',
    56: 'bsc',
    137: 'polygon',
    42161: 'arbitrum',
    10: 'optimism',
    8453: 'base',
    11155111: 'sepolia',
    97: 'bscTestnet'
  };
  return map[chainId] || null;
}
