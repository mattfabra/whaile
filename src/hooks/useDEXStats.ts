import { useState, useEffect } from 'react';
import { swapService } from '@/services/dex/swapService';

interface DEXStats {
  totalValueLocked: number;
  volume24h: number;
  fees24h: number;
  totalPools: number;
}

export const useDEXStats = (refreshInterval: number = 30000) => {
  const [stats, setStats] = useState<DEXStats>({
    totalValueLocked: 0,
    volume24h: 0,
    fees24h: 0,
    totalPools: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = async () => {
    try {
      setError(null);
      const data = await swapService.getPoolAnalytics();
      setStats(data);
    } catch (err) {
      console.error('Error loading DEX stats:', err);
      setError(err instanceof Error ? err.message : 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
    
    // Set up polling for real-time updates
    const interval = setInterval(loadStats, refreshInterval);
    
    return () => clearInterval(interval);
  }, [refreshInterval]);

  return {
    stats,
    loading,
    error,
    refresh: loadStats
  };
};
