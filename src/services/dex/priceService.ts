import { supabase } from '@/integrations/supabase/client';
import { ChainlinkOracleService } from './chainlinkOracleService';
import { ethers } from 'ethers';

export interface RealTimePrice {
  symbol: string;
  price: number;
  change24h: number;
  volume24h: number;
  lastUpdated: string;
  confidence: number;
  source: 'chainlink' | 'coingecko' | 'database' | 'fallback';
}

export class PriceService {
  private priceCache = new Map<string, RealTimePrice>();
  private cacheExpiry = 5 * 60 * 1000; // 5 minutes
  private chainlinkService: ChainlinkOracleService | null = null;
  private provider: ethers.Provider | null = null;

  /**
   * Initialize with provider for Chainlink oracle access
   */
  initialize(provider: ethers.Provider) {
    this.provider = provider;
    this.chainlinkService = new ChainlinkOracleService(provider);
  }

  async getRealTimePrices(symbols: string[]): Promise<RealTimePrice[]> {
    const now = Date.now();
    const cachedPrices: RealTimePrice[] = [];
    const missingSymbols: string[] = [];

    // Check cache first
    for (const symbol of symbols) {
      const cached = this.priceCache.get(symbol);
      if (cached && (now - new Date(cached.lastUpdated).getTime()) < this.cacheExpiry) {
        cachedPrices.push(cached);
      } else {
        missingSymbols.push(symbol);
      }
    }

    // Fetch missing prices using multi-tier approach
    if (missingSymbols.length > 0) {
      const freshPrices = await this.fetchPricesMultiTier(missingSymbols);
      cachedPrices.push(...freshPrices);
    }

    return cachedPrices;
  }

  /**
   * Fetch prices using multi-tier approach:
   * 1. Chainlink Oracle (most reliable)
   * 2. CoinGecko API
   * 3. Database fallback
   * 4. Hardcoded fallback
   */
  private async fetchPricesMultiTier(symbols: string[]): Promise<RealTimePrice[]> {
    const prices: RealTimePrice[] = [];
    const remainingSymbols = [...symbols];

    // TIER 1: Try Chainlink Oracle first (if initialized)
    if (this.chainlinkService) {
      try {
        const chainlinkPrices = await this.chainlinkService.getPrices(remainingSymbols);
        
        chainlinkPrices.forEach((chainlinkPrice, symbol) => {
          const price: RealTimePrice = {
            symbol,
            price: chainlinkPrice.price,
            change24h: 0, // Not provided by Chainlink
            volume24h: 0,
            lastUpdated: chainlinkPrice.updatedAt.toISOString(),
            confidence: chainlinkPrice.confidence,
            source: 'chainlink'
          };
          
          prices.push(price);
          this.priceCache.set(symbol, price);
          
          const index = remainingSymbols.indexOf(symbol);
          if (index > -1) remainingSymbols.splice(index, 1);
        });

        console.log(`✅ Got ${chainlinkPrices.size} prices from Chainlink`);
      } catch (error) {
        console.warn('Chainlink oracle failed, falling back to CoinGecko:', error);
      }
    }

    // TIER 2: Try CoinGecko API for remaining symbols
    if (remainingSymbols.length > 0) {
      try {
        const coingeckoPrices = await this.fetchFromCoinGecko(remainingSymbols);
        prices.push(...coingeckoPrices);
        
        coingeckoPrices.forEach(price => {
          const index = remainingSymbols.indexOf(price.symbol);
          if (index > -1) remainingSymbols.splice(index, 1);
        });

        console.log(`✅ Got ${coingeckoPrices.length} prices from CoinGecko`);
      } catch (error) {
        console.warn('CoinGecko API failed, falling back to database:', error);
      }
    }

    // TIER 3: Try database for remaining symbols
    if (remainingSymbols.length > 0) {
      try {
        const dbPrices = await this.getDatabasePrices(remainingSymbols);
        prices.push(...dbPrices);
        
        dbPrices.forEach(price => {
          const index = remainingSymbols.indexOf(price.symbol);
          if (index > -1) remainingSymbols.splice(index, 1);
        });

        console.log(`✅ Got ${dbPrices.length} prices from database`);
      } catch (error) {
        console.warn('Database fallback failed:', error);
      }
    }

    // TIER 4: Use hardcoded fallback for any remaining symbols
    if (remainingSymbols.length > 0) {
      console.warn(`⚠️ Using hardcoded fallback for ${remainingSymbols.length} symbols:`, remainingSymbols);
      const fallbackPrices = remainingSymbols.map(symbol => ({
        symbol,
        price: this.getFallbackPrice(symbol),
        change24h: 0,
        volume24h: 0,
        lastUpdated: new Date().toISOString(),
        confidence: 0.5,
        source: 'fallback' as const
      }));
      prices.push(...fallbackPrices);
    }

    return prices;
  }

  /**
   * Fetch prices from CoinGecko API
   */
  private async fetchFromCoinGecko(symbols: string[]): Promise<RealTimePrice[]> {
    try {
      // Map symbols to CoinGecko IDs
      const coinGeckoIds: Record<string, string> = {
        'BTC': 'bitcoin',
        'ETH': 'ethereum',
        'USDT': 'tether',
        'USDC': 'usd-coin',
        'BNB': 'binancecoin',
        'ADA': 'cardano',
        'SOL': 'solana',
        'DOT': 'polkadot',
        'LINK': 'chainlink',
        'UNI': 'uniswap',
        'MATIC': 'matic-network',
        'AVAX': 'avalanche-2',
        'WETH': 'ethereum',
        'WBTC': 'wrapped-bitcoin'
      };

      const ids = symbols
        .map(s => coinGeckoIds[s.toUpperCase()])
        .filter(id => id)
        .join(',');

      if (!ids) return [];

      const response = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`
      );

      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      const prices: RealTimePrice[] = [];

      Object.entries(coinGeckoIds).forEach(([symbol, coinId]) => {
        if (symbols.includes(symbol) && data[coinId]) {
          const priceData = data[coinId];
          const price: RealTimePrice = {
            symbol,
            price: priceData.usd || 0,
            change24h: priceData.usd_24h_change || 0,
            volume24h: priceData.usd_24h_vol || 0,
            lastUpdated: new Date().toISOString(),
            confidence: 0.85,
            source: 'coingecko'
          };
          
          prices.push(price);
          this.priceCache.set(symbol, price);
        }
      });

      return prices;
    } catch (error) {
      console.error('CoinGecko API error:', error);
      throw error;
    }
  }

  private async getDatabasePrices(symbols: string[]): Promise<RealTimePrice[]> {
    try {
      // Use fallback prices from price_history table since price_oracles doesn't exist yet
      const { data, error } = await supabase
        .from('price_history')
        .select('*')
        .in('asset_symbol', symbols)
        .order('timestamp', { ascending: false })
        .limit(symbols.length);

      if (error) throw error;

      // Get latest price for each symbol
      const latestPrices = new Map<string, any>();
      data?.forEach(price => {
        if (!latestPrices.has(price.asset_symbol) || 
            new Date(price.timestamp!) > new Date(latestPrices.get(price.asset_symbol).timestamp!)) {
          latestPrices.set(price.asset_symbol, price);
        }
      });

      return Array.from(latestPrices.values()).map(p => ({
        symbol: p.asset_symbol,
        price: parseFloat(p.price.toString()),
        change24h: 0, // Not available in current schema
        volume24h: parseFloat(p.volume_24h?.toString() || '0'),
        lastUpdated: p.timestamp!,
        confidence: 0.8, // Default confidence
        source: 'database'
      }));

    } catch (error) {
      console.error('Failed to fetch database prices:', error);
      
      // Return hardcoded fallback prices for production readiness
      return symbols.map(symbol => ({
        symbol,
        price: this.getFallbackPrice(symbol),
        change24h: 0,
        volume24h: 0,
        lastUpdated: new Date().toISOString(),
        confidence: 0.5,
        source: 'fallback'
      }));
    }
  }

  private getFallbackPrice(symbol: string): number {
    // Hardcoded fallback prices for production use
    const fallbackPrices: Record<string, number> = {
      'BTC': 45000,
      'ETH': 2500,
      'USDT': 1,
      'USDC': 1,
      'BNB': 300,
      'ADA': 0.5,
      'SOL': 100,
      'DOT': 7,
      'LINK': 15,
      'UNI': 6,
      'MATIC': 0.8,
      'AVAX': 25
    };

    return fallbackPrices[symbol.toUpperCase()] || 1;
  }

  async getTokenPrice(symbol: string): Promise<number> {
    const prices = await this.getRealTimePrices([symbol]);
    return prices.find(p => p.symbol === symbol)?.price || 0;
  }

  async validatePriceImpact(
    tokenIn: string,
    tokenOut: string,
    amountIn: number,
    amountOut: number
  ): Promise<{ isValid: boolean; priceImpact: number; reason?: string }> {
    try {
      const prices = await this.getRealTimePrices([tokenIn, tokenOut]);
      const tokenInPrice = prices.find(p => p.symbol === tokenIn)?.price;
      const tokenOutPrice = prices.find(p => p.symbol === tokenOut)?.price;

      if (!tokenInPrice || !tokenOutPrice) {
        return { isValid: false, priceImpact: 0, reason: 'Unable to fetch current prices' };
      }

      const expectedValue = amountIn * tokenInPrice;
      const actualValue = amountOut * tokenOutPrice;
      const priceImpact = Math.abs(expectedValue - actualValue) / expectedValue * 100;

      // Consider high impact if > 5%
      const isValid = priceImpact <= 5;

      return {
        isValid,
        priceImpact,
        reason: !isValid ? `Price impact too high: ${priceImpact.toFixed(2)}%` : undefined
      };

    } catch (error) {
      console.error('Price impact validation error:', error);
      return { isValid: false, priceImpact: 0, reason: 'Price validation failed' };
    }
  }

  // Clear cache manually
  clearCache(): void {
    this.priceCache.clear();
  }

  // Get cached price without network call
  getCachedPrice(symbol: string): RealTimePrice | null {
    const cached = this.priceCache.get(symbol);
    if (cached) {
      const age = Date.now() - new Date(cached.lastUpdated).getTime();
      return age < this.cacheExpiry ? cached : null;
    }
    return null;
  }
}

export const priceService = new PriceService();