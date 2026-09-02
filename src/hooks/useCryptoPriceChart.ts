import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchPriceHistory, SYMBOL_TO_ID } from '@/services/crypto/coingeckoApi';
import { generateFallbackChartData, generateAnchoredChartData } from '@/services/crypto/chartFallback';

export interface ChartDataPoint {
  timestamp: number;
  price: number;
  date: string;
  time: string;
}

interface ChartCacheItem {
  data: ChartDataPoint[];
  timestamp: number;
}

// Period configurations
const PERIOD_CONFIG = {
  '1h': { days: 1, cacheMs: 30 * 1000 }, // 30 seconds cache
  '24h': { days: 1, cacheMs: 30 * 1000 }, // 30 seconds cache
  '7d': { days: 7, cacheMs: 5 * 60 * 1000 }, // 5 minutes cache
  '30d': { days: 30, cacheMs: 5 * 60 * 1000 }, // 5 minutes cache
  '90d': { days: 90, cacheMs: 10 * 60 * 1000 }, // 10 minutes cache
};

type TimeRange = keyof typeof PERIOD_CONFIG;

// Global cache for chart data
const chartCache = new Map<string, ChartCacheItem>();

interface ChartOptions {
  /** Preço atual (USD) usado para ancorar a série quando não há histórico oficial. */
  basePrice?: number;
  change24h?: number;
}

export const useCryptoPriceChart = (
  symbol: string,
  timeRange: TimeRange = '24h',
  options: ChartOptions = {},
) => {
  const { basePrice = 0, change24h = 0 } = options;
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  
  const refreshIntervalRef = useRef<NodeJS.Timeout>();
  const mountedRef = useRef(true);

  const getCacheKey = (sym: string, range: string) => `${sym}-${range}`;

  const processRawData = useCallback((rawData: [number, number][], range: TimeRange): ChartDataPoint[] => {
    if (!rawData || rawData.length === 0) return [];

    // Filter data based on time range
    const now = Date.now();
    let filterTime = now;
    
    switch (range) {
      case '1h':
        filterTime = now - (1 * 60 * 60 * 1000); // 1 hour ago
        break;
      case '24h':
        filterTime = now - (24 * 60 * 60 * 1000); // 24 hours ago
        break;
      case '7d':
        filterTime = now - (7 * 24 * 60 * 60 * 1000); // 7 days ago
        break;
      case '30d':
        filterTime = now - (30 * 24 * 60 * 60 * 1000); // 30 days ago
        break;
      case '90d':
        filterTime = now - (90 * 24 * 60 * 60 * 1000); // 90 days ago
        break;
    }

    return rawData
      .filter(([timestamp]) => timestamp >= filterTime)
      .map(([timestamp, price]) => {
        const date = new Date(timestamp);
        return {
          timestamp,
          price,
          date: date.toISOString().split('T')[0],
          time: date.toLocaleTimeString('pt-BR', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })
        };
      })
      .sort((a, b) => a.timestamp - b.timestamp);
  }, []);

  const fetchChartData = useCallback(async (forceRefresh = false) => {
    if (!symbol) {
      setChartData([]);
      return;
    }

    // Ativos sem histórico oficial (ex.: ações tokenizadas) — série aproximada
    // ancorada no preço atual, sempre atualizada para o símbolo pesquisado.
    if (!SYMBOL_TO_ID[symbol.toUpperCase()]) {
      const days = PERIOD_CONFIG[timeRange].days;
      const anchored = generateAnchoredChartData(symbol, days, basePrice, change24h);
      const processed = processRawData(anchored.prices, timeRange);
      if (mountedRef.current) {
        setChartData(processed);
        setLastUpdate(new Date());
        setError(processed.length ? null : 'Dados de preço não disponíveis');
        setIsLoading(false);
      }
      return;
    }

    const cacheKey = getCacheKey(symbol, timeRange);
    const config = PERIOD_CONFIG[timeRange];
    const cached = chartCache.get(cacheKey);

    // Return cached data if valid and not forcing refresh
    if (!forceRefresh && cached && Date.now() - cached.timestamp < config.cacheMs) {
      setChartData(cached.data);
      setLastUpdate(new Date(cached.timestamp));
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetchPriceHistory(symbol.toUpperCase(), config.days);
      
      if (!response.prices || response.prices.length === 0) {
        throw new Error('Dados de preço não disponíveis');
      }

      const processedData = processRawData(response.prices, timeRange);
      
      if (processedData.length === 0) {
        throw new Error('Nenhum dado disponível para o período selecionado');
      }

      // Cache the data
      chartCache.set(cacheKey, {
        data: processedData,
        timestamp: Date.now()
      });

      if (mountedRef.current) {
        setChartData(processedData);
        setLastUpdate(new Date());
        setError(null);
      }
    } catch (err) {
      console.error('Error fetching chart data:', err);
      if (mountedRef.current) {
        // Use fallback data when API fails
        try {
          const fallbackData = generateFallbackChartData(symbol, config.days);
          const processedFallbackData = processRawData(fallbackData.prices, timeRange);
          
          setChartData(processedFallbackData);
          setLastUpdate(new Date());
          setError('Usando dados simulados - API temporariamente indisponível');
        } catch (fallbackErr) {
          setError(err instanceof Error ? err.message : 'Erro ao carregar dados do gráfico');
          
          // Try to use cached data even if expired
          if (cached) {
            setChartData(cached.data);
            setLastUpdate(new Date(cached.timestamp));
          }
        }
      }
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [symbol, timeRange, processRawData, basePrice, change24h]);

  // Auto-refresh setup
  useEffect(() => {
    const config = PERIOD_CONFIG[timeRange];
    
    // Clear existing interval
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
    }

    // Initial fetch
    fetchChartData();

    // Set up auto-refresh for short-term charts
    if (timeRange === '1h' || timeRange === '24h') {
      refreshIntervalRef.current = setInterval(() => {
        fetchChartData();
      }, config.cacheMs);
    }

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [fetchChartData, timeRange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, []);

  const refreshData = useCallback(() => {
    fetchChartData(true);
  }, [fetchChartData]);

  const clearCache = useCallback(() => {
    chartCache.clear();
  }, []);

  return {
    chartData,
    isLoading,
    error,
    lastUpdate,
    refreshData,
    clearCache,
    hasData: chartData.length > 0
  };
};