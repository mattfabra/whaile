import { supabase } from '@/integrations/supabase/client';
import { unifiedPriceOracle } from './unifiedPriceOracle';

export interface PricePoint {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface VolumePoint {
  timestamp: number;
  volume: number;
  fees: number;
}

export interface PortfolioSnapshot {
  timestamp: number;
  totalValue: number;
  profit: number;
  profitPercent: number;
}

export interface PoolPerformance {
  poolId: string;
  poolName: string;
  token0Symbol: string;
  token1Symbol: string;
  tvl: number;
  volume24h: number;
  fees24h: number;
  apy: number;
  tvlChange24h: number;
  volumeChange24h: number;
}

export interface UserTransaction {
  id: string;
  type: 'swap' | 'add_liquidity' | 'remove_liquidity';
  tokenIn: string;
  tokenOut: string;
  amountIn: number;
  amountOut: number;
  fee: number;
  priceImpact: number;
  timestamp: number;
  txHash?: string;
  status: 'pending' | 'completed' | 'failed';
}

class AnalyticsService {
  /**
   * Get historical price data for charting
   */
  async getPriceHistory(
    tokenSymbol: string,
    period: '1h' | '24h' | '7d' | '30d' = '24h'
  ): Promise<PricePoint[]> {
    try {
      console.log(`📊 [Analytics] Fetching price history for ${tokenSymbol} (${period})`);

      // Calculate time range
      const now = Date.now();
      const timeRanges = {
        '1h': 60 * 60 * 1000,
        '24h': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000
      };
      const startTime = new Date(now - timeRanges[period]).toISOString();

      // Fetch from price_history table
      const { data, error } = await supabase
        .from('price_history')
        .select('*')
        .eq('asset_symbol', tokenSymbol)
        .gte('timestamp', startTime)
        .order('timestamp', { ascending: true });

      if (error) throw error;

      if (!data || data.length === 0) {
        console.log('⚠️ [Analytics] No price history found, generating synthetic data');
        return this.generateSyntheticPriceData(tokenSymbol, period);
      }

      // Convert to candlestick format (group by time intervals)
      const interval = this.getInterval(period);
      const candlesticks = this.groupIntoCandlesticks(data, interval);

      console.log(`✅ [Analytics] Loaded ${candlesticks.length} price points`);
      return candlesticks;

    } catch (error) {
      console.error('❌ [Analytics] Error fetching price history:', error);
      return this.generateSyntheticPriceData(tokenSymbol, period);
    }
  }

  /**
   * Get volume history for a pool or token
   */
  async getVolumeHistory(
    poolId?: string,
    period: '24h' | '7d' | '30d' = '24h'
  ): Promise<VolumePoint[]> {
    try {
      const now = Date.now();
      const timeRanges = {
        '24h': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000
      };
      const startTime = new Date(now - timeRanges[period]).toISOString();

      // For now, generate synthetic data
      // In production, you'd query transaction history
      return this.generateSyntheticVolumeData(period);

    } catch (error) {
      console.error('❌ [Analytics] Error fetching volume history:', error);
      return [];
    }
  }

  /**
   * Get user's portfolio history for P&L tracking
   */
  async getPortfolioHistory(
    userId: string,
    period: '24h' | '7d' | '30d' = '7d'
  ): Promise<PortfolioSnapshot[]> {
    try {
      console.log(`📊 [Analytics] Fetching portfolio history for user ${userId}`);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user || user.id !== userId) {
        throw new Error('Unauthorized');
      }

      // Fetch user's positions
      const { data: positions, error: positionsError } = await supabase
        .from('positions')
        .select('*')
        .eq('user_id', userId);

      if (positionsError) throw positionsError;

      // Calculate current total value
      let totalValue = 0;
      if (positions) {
        for (const position of positions) {
          const price = await unifiedPriceOracle.getTokenPrice(position.asset_symbol, 1);
          totalValue += parseFloat(String(position.amount)) * price.price;
        }
      }

      // For now, generate synthetic historical data
      // In production, you'd track portfolio value over time
      return this.generateSyntheticPortfolioData(totalValue, period);

    } catch (error) {
      console.error('❌ [Analytics] Error fetching portfolio history:', error);
      return [];
    }
  }

  /**
   * Get top performing pools
   */
  async getTopPools(limit: number = 10): Promise<PoolPerformance[]> {
    try {
      const { data: pools, error } = await supabase
        .from('pools')
        .select('*')
        .eq('is_active', true)
        .eq('pool_type', 'swap')
        .order('total_value_locked', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return (pools || []).map(pool => ({
        poolId: pool.id,
        poolName: `${pool.token0_symbol}/${pool.token1_symbol}`,
        token0Symbol: pool.token0_symbol,
        token1Symbol: pool.token1_symbol,
        tvl: parseFloat(String(pool.total_value_locked || '0')),
        volume24h: parseFloat(String(pool.volume_24h || '0')),
        fees24h: parseFloat(String(pool.fees_24h || '0')),
        apy: parseFloat(String(pool.apy || '0')),
        tvlChange24h: Math.random() * 20 - 10, // Mock data
        volumeChange24h: Math.random() * 40 - 20 // Mock data
      }));

    } catch (error) {
      console.error('❌ [Analytics] Error fetching top pools:', error);
      return [];
    }
  }

  /**
   * Get user's transaction history
   */
  async getUserTransactions(
    userId: string,
    limit: number = 50
  ): Promise<UserTransaction[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || user.id !== userId) {
        throw new Error('Unauthorized');
      }

      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return (data || []).map(tx => ({
        id: tx.id,
        type: tx.transaction_type === 'swap' ? 'swap' : 
              tx.transaction_type === 'add_liquidity' ? 'add_liquidity' : 'remove_liquidity',
        tokenIn: tx.from_asset || '',
        tokenOut: tx.to_asset || '',
        amountIn: parseFloat(String(tx.from_amount || '0')),
        amountOut: parseFloat(String(tx.to_amount || '0')),
        fee: parseFloat(String(tx.protocol_fee || '0')),
        priceImpact: parseFloat(String(tx.slippage || '0')),
        timestamp: new Date(tx.created_at!).getTime(),
        txHash: tx.tx_hash || undefined,
        status: tx.status as 'pending' | 'completed' | 'failed'
      }));

    } catch (error) {
      console.error('❌ [Analytics] Error fetching user transactions:', error);
      return [];
    }
  }

  // Helper methods for data generation and grouping

  private getInterval(period: string): number {
    const intervals = {
      '1h': 5 * 60 * 1000, // 5 minutes
      '24h': 60 * 60 * 1000, // 1 hour
      '7d': 6 * 60 * 60 * 1000, // 6 hours
      '30d': 24 * 60 * 60 * 1000 // 1 day
    };
    return intervals[period as keyof typeof intervals] || intervals['24h'];
  }

  private groupIntoCandlesticks(data: any[], interval: number): PricePoint[] {
    const grouped: { [key: number]: any[] } = {};

    data.forEach(point => {
      const timestamp = new Date(point.timestamp!).getTime();
      const bucketTime = Math.floor(timestamp / interval) * interval;
      
      if (!grouped[bucketTime]) {
        grouped[bucketTime] = [];
      }
      grouped[bucketTime].push(point);
    });

    return Object.entries(grouped).map(([time, points]) => {
      const prices = points.map(p => parseFloat(String(p.price)));
      const volumes = points.map(p => parseFloat(String(p.volume_24h || '0')));
      
      return {
        timestamp: parseInt(time),
        open: prices[0],
        high: Math.max(...prices),
        low: Math.min(...prices),
        close: prices[prices.length - 1],
        volume: volumes.reduce((sum, v) => sum + v, 0) / volumes.length
      };
    }).sort((a, b) => a.timestamp - b.timestamp);
  }

  private generateSyntheticPriceData(tokenSymbol: string, period: string): PricePoint[] {
    const basePrice = tokenSymbol === 'ETH' ? 3000 : tokenSymbol === 'BTC' ? 65000 : 1;
    const points: PricePoint[] = [];
    const now = Date.now();
    
    const numPoints = {
      '1h': 12,
      '24h': 24,
      '7d': 42,
      '30d': 30
    }[period] || 24;

    const interval = this.getInterval(period);

    let lastPrice = basePrice;
    for (let i = numPoints; i >= 0; i--) {
      const timestamp = now - (i * interval);
      const volatility = basePrice * 0.02;
      const change = (Math.random() - 0.5) * volatility;
      
      lastPrice = Math.max(lastPrice + change, basePrice * 0.8);
      const high = lastPrice * (1 + Math.random() * 0.01);
      const low = lastPrice * (1 - Math.random() * 0.01);

      points.push({
        timestamp,
        open: lastPrice,
        high,
        low,
        close: lastPrice,
        volume: Math.random() * 1000000
      });
    }

    return points;
  }

  private generateSyntheticVolumeData(period: string): VolumePoint[] {
    const points: VolumePoint[] = [];
    const now = Date.now();
    
    const numPoints = {
      '24h': 24,
      '7d': 42,
      '30d': 30
    }[period] || 24;

    const interval = this.getInterval(period);

    for (let i = numPoints; i >= 0; i--) {
      const timestamp = now - (i * interval);
      const volume = Math.random() * 5000000 + 1000000;
      const fees = volume * 0.003;

      points.push({
        timestamp,
        volume,
        fees
      });
    }

    return points;
  }

  private generateSyntheticPortfolioData(currentValue: number, period: string): PortfolioSnapshot[] {
    const points: PortfolioSnapshot[] = [];
    const now = Date.now();
    
    const numPoints = {
      '24h': 24,
      '7d': 42,
      '30d': 30
    }[period] || 42;

    const interval = this.getInterval(period);
    const initialValue = currentValue * 0.9; // Assume 10% gain

    for (let i = numPoints; i >= 0; i--) {
      const timestamp = now - (i * interval);
      const progress = 1 - (i / numPoints);
      const value = initialValue + (currentValue - initialValue) * progress;
      const profit = value - initialValue;
      const profitPercent = (profit / initialValue) * 100;

      points.push({
        timestamp,
        totalValue: value,
        profit,
        profitPercent
      });
    }

    return points;
  }
}

export const analyticsService = new AnalyticsService();
