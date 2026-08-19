import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { analyticsService, PoolPerformance as PoolPerformanceType } from '@/services/dex/analyticsService';
import { formatCurrency } from '@/utils/cryptoFormatters';
import { TrendingUp, TrendingDown, Activity, DollarSign } from 'lucide-react';

export const PoolPerformance: React.FC = () => {
  const [pools, setPools] = useState<PoolPerformanceType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPools();
  }, []);

  const loadPools = async () => {
    setLoading(true);
    try {
      const data = await analyticsService.getTopPools(10);
      setPools(data);
    } catch (error) {
      console.error('Error loading pool performance:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Performing Pools</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="py-8 text-center text-muted-foreground">
            Loading pools...
          </div>
        ) : pools.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            No pools available
          </div>
        ) : (
          <div className="space-y-3">
            {pools.map((pool, index) => (
              <div 
                key={pool.poolId}
                className="p-4 rounded-lg bg-accent/30 hover:bg-accent/50 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/20 text-primary font-bold text-sm">
                      #{index + 1}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{pool.poolName}</h3>
                      <p className="text-xs text-muted-foreground">
                        {pool.token0Symbol} / {pool.token1Symbol}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-lg font-bold text-success">
                      {pool.apy.toFixed(2)}% APY
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {/* TVL */}
                  <div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                      <DollarSign className="h-3 w-3" />
                      <span>TVL</span>
                    </div>
                    <p className="font-semibold">${formatCurrency(pool.tvl, 0)}</p>
                    <div className={`flex items-center gap-1 text-xs mt-1 ${
                      pool.tvlChange24h >= 0 ? 'text-success' : 'text-destructive'
                    }`}>
                      {pool.tvlChange24h >= 0 ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      <span>{Math.abs(pool.tvlChange24h).toFixed(2)}%</span>
                    </div>
                  </div>

                  {/* Volume 24h */}
                  <div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                      <Activity className="h-3 w-3" />
                      <span>Volume 24h</span>
                    </div>
                    <p className="font-semibold">${formatCurrency(pool.volume24h, 0)}</p>
                    <div className={`flex items-center gap-1 text-xs mt-1 ${
                      pool.volumeChange24h >= 0 ? 'text-success' : 'text-destructive'
                    }`}>
                      {pool.volumeChange24h >= 0 ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      <span>{Math.abs(pool.volumeChange24h).toFixed(2)}%</span>
                    </div>
                  </div>

                  {/* Fees 24h */}
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Fees 24h</p>
                    <p className="font-semibold text-success">
                      ${formatCurrency(pool.fees24h, 0)}
                    </p>
                  </div>

                  {/* Volume/TVL Ratio */}
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Volume/TVL</p>
                    <p className="font-semibold">
                      {((pool.volume24h / pool.tvl) * 100).toFixed(2)}%
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
