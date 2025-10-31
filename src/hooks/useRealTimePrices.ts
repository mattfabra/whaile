/**
 * Real-Time Prices Hook
 * Manages real-time cryptocurrency prices with auto-refresh and multi-source aggregation
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { priceAggregator, type AggregatedPrice, type PriceAggregatorConfig } from '@/services/integrations/priceAggregator';
import { useNetwork } from '@/contexts/NetworkContext';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';

export interface UseRealTimePricesOptions {
  symbols: string[];
  autoRefresh?: boolean;
  refreshInterval?: number;
  enableChainlink?: boolean;
  enableCoinGecko?: boolean;
  minConfidence?: number;
  useWeightedAverage?: boolean;
}

export interface RealTimePricesState {
  prices: Map<string, AggregatedPrice>;
  isLoading: boolean;
  error: string | null;
  lastUpdate: number;
}

export function useRealTimePrices(options: UseRealTimePricesOptions) {
  const {
    symbols,
    autoRefresh = true,
    refreshInterval = 30000, // 30 seconds
    enableChainlink = true,
    enableCoinGecko = true,
    minConfidence = 0.7,
    useWeightedAverage = true
  } = options;

  const { currentNetworkKey, chainId, provider } = useNetwork();
  
  const [state, setState] = useState<RealTimePricesState>({
    prices: new Map(),
    isLoading: true,
    error: null,
    lastUpdate: 0
  });

  const refreshTimerRef = useRef<NodeJS.Timeout>();
  const isMountedRef = useRef(true);

  const fetchPrices = useCallback(async () => {
    if (!symbols || symbols.length === 0) {
      setState(prev => ({ ...prev, isLoading: false }));
      return;
    }

    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      const config: PriceAggregatorConfig = {
        enableChainlink,
        enableCoinGecko,
        chainId,
        provider: provider || undefined,
        minConfidence,
        useWeightedAverage
      };

      const prices = await priceAggregator.getBatchPrices(symbols, config);

      if (isMountedRef.current) {
        setState({
          prices,
          isLoading: false,
          error: null,
          lastUpdate: Date.now()
        });
      }
    } catch (error) {
      console.error('Error fetching real-time prices:', error);
      if (isMountedRef.current) {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: error instanceof Error ? error.message : 'Failed to fetch prices'
        }));
      }
    }
  }, [symbols, enableChainlink, enableCoinGecko, chainId, provider, minConfidence, useWeightedAverage]);

  // Initial fetch
  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;

    refreshTimerRef.current = setInterval(() => {
      fetchPrices();
    }, refreshInterval);

    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
      }
    };
  }, [autoRefresh, refreshInterval, fetchPrices]);

  // Cleanup
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
      }
    };
  }, []);

  const getPrice = useCallback((symbol: string): AggregatedPrice | undefined => {
    return state.prices.get(symbol);
  }, [state.prices]);

  const getPriceValue = useCallback((symbol: string): number | null => {
    const priceData = state.prices.get(symbol);
    return priceData ? priceData.price : null;
  }, [state.prices]);

  const refresh = useCallback(async () => {
    await fetchPrices();
  }, [fetchPrices]);

  const clearCache = useCallback(() => {
    priceAggregator.clearCache();
    fetchPrices();
  }, [fetchPrices]);

  return {
    prices: state.prices,
    pricesArray: Array.from(state.prices.values()),
    isLoading: state.isLoading,
    error: state.error,
    lastUpdate: state.lastUpdate,
    getPrice,
    getPriceValue,
    refresh,
    clearCache
  };
}

/**
 * Hook for single token price
 */
export function useRealTimePrice(symbol: string, options?: Omit<UseRealTimePricesOptions, 'symbols'>) {
  const result = useRealTimePrices({
    ...options,
    symbols: [symbol]
  });

  return {
    price: result.getPrice(symbol),
    priceValue: result.getPriceValue(symbol),
    isLoading: result.isLoading,
    error: result.error,
    lastUpdate: result.lastUpdate,
    refresh: result.refresh,
    clearCache: result.clearCache
  };
}
