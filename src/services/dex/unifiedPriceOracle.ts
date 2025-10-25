import { chainlinkPriceService } from '@/services/web3/chainlinkPriceFeeds';
import { priceService } from './priceService';
import { supabase } from '@/integrations/supabase/client';
import { ethers } from 'ethers';

export interface UnifiedPriceResult {
  price: number;
  source: 'chainlink' | 'pool' | 'coingecko' | 'database' | 'fallback';
  confidence: number; // 0-1 scale
  timestamp: number;
  metadata?: {
    poolId?: string;
    tvl?: number;
    roundId?: string;
  };
}

// Stablecoin prices (always $1)
const STABLECOINS = ['USDC', 'USDT', 'DAI', 'BUSD', 'FRAX'];

// Fallback prices for major tokens
const FALLBACK_PRICES: Record<string, number> = {
  'ETH': 3000,
  'WETH': 3000,
  'BTC': 65000,
  'WBTC': 65000,
  'USDC': 1,
  'USDT': 1,
  'DAI': 1,
  'LINK': 15
};

class UnifiedPriceOracle {
  private priceCache: Map<string, { result: UnifiedPriceResult; expiresAt: number }> = new Map();
  private readonly CACHE_DURATION = 2 * 60 * 1000; // 2 minutes

  /**
   * Get token price using multiple sources with intelligent fallback
   */
  async getTokenPrice(
    symbol: string,
    chainId: number,
    provider?: ethers.Provider,
    preferredSource?: 'chainlink' | 'pool' | 'api'
  ): Promise<UnifiedPriceResult> {
    try {
      const upperSymbol = symbol.toUpperCase();
      
      // Check stablecoins first
      if (STABLECOINS.includes(upperSymbol)) {
        return {
          price: 1.0,
          source: 'fallback',
          confidence: 1.0,
          timestamp: Math.floor(Date.now() / 1000)
        };
      }

      // Check cache
      const cacheKey = `${upperSymbol}-${chainId}`;
      const cached = this.priceCache.get(cacheKey);
      if (cached && Date.now() < cached.expiresAt) {
        console.log(`💾 [Oracle] Cache hit for ${upperSymbol}`);
        return cached.result;
      }

      // Try sources in priority order (unless preferred source specified)
      let result: UnifiedPriceResult | null = null;

      // 1. Try Chainlink (highest confidence)
      if (!preferredSource || preferredSource === 'chainlink') {
        result = await this.tryChainlink(upperSymbol, chainId, provider);
        if (result) {
          this.cacheResult(cacheKey, result);
          return result;
        }
      }

      // 2. Try Pool Reserves (high confidence if TVL > $10k)
      if (!preferredSource || preferredSource === 'pool') {
        result = await this.tryPoolReserves(upperSymbol, chainId);
        if (result) {
          this.cacheResult(cacheKey, result);
          return result;
        }
      }

      // 3. Try CoinGecko API (high confidence, off-chain)
      if (!preferredSource || preferredSource === 'api') {
        result = await this.tryCoinGecko(upperSymbol);
        if (result) {
          this.cacheResult(cacheKey, result);
          return result;
        }
      }

      // 4. Try Database (medium confidence)
      result = await this.tryDatabase(upperSymbol);
      if (result) {
        this.cacheResult(cacheKey, result);
        return result;
      }

      // 5. Fallback to hardcoded prices
      result = this.getFallbackPrice(upperSymbol);
      this.cacheResult(cacheKey, result);
      return result;

    } catch (error) {
      console.error('❌ [Oracle] Error getting token price:', error);
      return this.getFallbackPrice(symbol.toUpperCase());
    }
  }

  /**
   * Try fetching price from Chainlink
   */
  private async tryChainlink(
    symbol: string,
    chainId: number,
    provider?: ethers.Provider
  ): Promise<UnifiedPriceResult | null> {
    try {
      if (!provider) {
        console.log('📊 [Oracle] No provider for Chainlink, skipping');
        return null;
      }

      const result = await chainlinkPriceService.getPrice(symbol, chainId, provider);
      if (!result) return null;

      console.log(`✅ [Oracle] Chainlink price for ${symbol}: $${result.price.toFixed(2)}`);
      return {
        price: result.price,
        source: 'chainlink',
        confidence: 0.99,
        timestamp: result.timestamp,
        metadata: { roundId: result.roundId }
      };
    } catch (error) {
      console.error('❌ [Oracle] Chainlink error:', error);
      return null;
    }
  }

  /**
   * Try calculating price from pool reserves
   */
  private async tryPoolReserves(
    symbol: string,
    chainId: number
  ): Promise<UnifiedPriceResult | null> {
    try {
      // Find largest pool containing this token
      const { data: pools, error } = await supabase
        .from('pools')
        .select('*')
        .eq('is_active', true)
        .eq('pool_type', 'swap')
        .or(`token0_symbol.eq.${symbol},token1_symbol.eq.${symbol}`)
        .order('total_value_locked', { ascending: false })
        .limit(1);

      if (error || !pools || pools.length === 0) {
        console.log(`📊 [Oracle] No pools found for ${symbol}`);
        return null;
      }

      const pool = pools[0];
      
      // Skip if TVL too low (< $10k)
      const tvl = parseFloat(pool.total_value_locked?.toString() || '0');
      if (tvl < 10000) {
        console.log(`📊 [Oracle] Pool TVL too low for ${symbol}: $${tvl.toFixed(2)}`);
        return null;
      }

      // Determine which token is the target
      const isToken0 = pool.token0_symbol === symbol;
      const baseTokenSymbol = isToken0 ? pool.token1_symbol : pool.token0_symbol;

      // Get base token price (must be a stablecoin or known token)
      let basePrice: number;
      if (STABLECOINS.includes(baseTokenSymbol)) {
        basePrice = 1.0;
      } else {
        // Recursively get base token price (only from Chainlink or CoinGecko to avoid infinite loop)
        const baseResult = await this.tryCoinGecko(baseTokenSymbol);
        if (!baseResult) {
          console.log(`📊 [Oracle] Cannot get base price for ${baseTokenSymbol}`);
          return null;
        }
        basePrice = baseResult.price;
      }

      // Calculate price from reserves
      const reserve0 = parseFloat(String(pool.reserve0 || '0'));
      const reserve1 = parseFloat(String(pool.reserve1 || '0'));

      if (reserve0 === 0 || reserve1 === 0) {
        console.log(`📊 [Oracle] Empty reserves for ${symbol}`);
        return null;
      }

      const price = isToken0
        ? (reserve1 / reserve0) * basePrice  // token0 price = (reserve1 / reserve0) * base_price
        : (reserve0 / reserve1) * basePrice; // token1 price = (reserve0 / reserve1) * base_price

      console.log(`✅ [Oracle] Pool price for ${symbol}: $${price.toFixed(2)} (TVL: $${tvl.toFixed(0)})`);
      return {
        price,
        source: 'pool',
        confidence: 0.90,
        timestamp: Math.floor(Date.now() / 1000),
        metadata: { poolId: pool.id, tvl }
      };

    } catch (error) {
      console.error('❌ [Oracle] Pool reserves error:', error);
      return null;
    }
  }

  /**
   * Try fetching price from CoinGecko
   */
  private async tryCoinGecko(symbol: string): Promise<UnifiedPriceResult | null> {
    try {
      const price = await priceService.getTokenPrice(symbol);
      if (!price) return null;

      console.log(`✅ [Oracle] CoinGecko price for ${symbol}: $${price.toFixed(2)}`);
      return {
        price,
        source: 'coingecko',
        confidence: 0.95,
        timestamp: Math.floor(Date.now() / 1000)
      };
    } catch (error) {
      console.error('❌ [Oracle] CoinGecko error:', error);
      return null;
    }
  }

  /**
   * Try fetching price from database (price_history)
   */
  private async tryDatabase(symbol: string): Promise<UnifiedPriceResult | null> {
    try {
      const { data, error } = await supabase
        .from('price_history')
        .select('price, timestamp')
        .eq('asset_symbol', symbol)
        .order('timestamp', { ascending: false })
        .limit(1)
        .single();

      if (error || !data) {
        console.log(`📊 [Oracle] No database price for ${symbol}`);
        return null;
      }

      const price = parseFloat(String(data.price));
      const timestamp = new Date(data.timestamp!).getTime() / 1000;
      const age = Math.floor(Date.now() / 1000) - timestamp;

      // Reduce confidence based on age
      const confidence = Math.max(0.5, 0.70 - (age / 86400) * 0.1); // Decay over 24h

      console.log(`✅ [Oracle] Database price for ${symbol}: $${price.toFixed(2)} (age: ${Math.floor(age / 60)}m)`);
      return {
        price,
        source: 'database',
        confidence,
        timestamp
      };
    } catch (error) {
      console.error('❌ [Oracle] Database error:', error);
      return null;
    }
  }

  /**
   * Get fallback price from hardcoded values
   */
  private getFallbackPrice(symbol: string): UnifiedPriceResult {
    const price = FALLBACK_PRICES[symbol] || 0;
    console.warn(`⚠️ [Oracle] Using fallback price for ${symbol}: $${price}`);
    
    return {
      price,
      source: 'fallback',
      confidence: 0.30,
      timestamp: Math.floor(Date.now() / 1000)
    };
  }

  /**
   * Calculate Time-Weighted Average Price (TWAP)
   */
  async getTWAP(
    symbol: string,
    periodMinutes: number = 60
  ): Promise<number | null> {
    try {
      const startTime = new Date(Date.now() - periodMinutes * 60 * 1000).toISOString();

      const { data, error } = await supabase
        .from('price_history')
        .select('price, timestamp')
        .eq('asset_symbol', symbol)
        .gte('timestamp', startTime)
        .order('timestamp', { ascending: true });

      if (error || !data || data.length < 2) {
        console.log(`📊 [Oracle] Insufficient data for TWAP of ${symbol}`);
        return null;
      }

      // Calculate TWAP
      let totalWeightedPrice = 0;
      let totalWeight = 0;

      for (let i = 0; i < data.length - 1; i++) {
        const price = parseFloat(data[i].price.toString());
        const currentTime = new Date(data[i].timestamp!).getTime();
        const nextTime = new Date(data[i + 1].timestamp!).getTime();
        const weight = (nextTime - currentTime) / 1000; // Weight in seconds

        totalWeightedPrice += price * weight;
        totalWeight += weight;
      }

      const twap = totalWeight > 0 ? totalWeightedPrice / totalWeight : null;
      
      if (twap) {
        console.log(`✅ [Oracle] TWAP for ${symbol} (${periodMinutes}m): $${twap.toFixed(2)}`);
      }

      return twap;
    } catch (error) {
      console.error('❌ [Oracle] TWAP error:', error);
      return null;
    }
  }

  /**
   * Get multiple token prices in parallel
   */
  async getBatchPrices(
    symbols: string[],
    chainId: number,
    provider?: ethers.Provider
  ): Promise<Map<string, UnifiedPriceResult>> {
    const results = new Map<string, UnifiedPriceResult>();

    const promises = symbols.map(async (symbol) => {
      const price = await this.getTokenPrice(symbol, chainId, provider);
      results.set(symbol, price);
    });

    await Promise.all(promises);
    return results;
  }

  /**
   * Cache a price result
   */
  private cacheResult(key: string, result: UnifiedPriceResult): void {
    this.priceCache.set(key, {
      result,
      expiresAt: Date.now() + this.CACHE_DURATION
    });
  }

  /**
   * Clear the cache
   */
  clearCache(): void {
    this.priceCache.clear();
  }
}

export const unifiedPriceOracle = new UnifiedPriceOracle();
