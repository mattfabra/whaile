import { ethers } from 'ethers';
import { multiChainService } from './multiChainService';

export interface PriceData {
  price: number;
  timestamp: number;
  change24h: number;
  volume24h: number;
}

export class PriceOracle {
  private priceCache = new Map<string, { data: PriceData; expiry: number }>();
  private readonly CACHE_DURATION = 30000; // 30 seconds

  async getTokenPrice(tokenSymbol: string, chainKey?: string): Promise<PriceData> {
    const cacheKey = `${tokenSymbol}-${chainKey || 'default'}`;
    const cached = this.priceCache.get(cacheKey);
    
    if (cached && cached.expiry > Date.now()) {
      return cached.data;
    }

    try {
      // In production, integrate with Chainlink, Coingecko, or other price feeds
      const mockPrice = this.getMockPrice(tokenSymbol);
      
      const priceData: PriceData = {
        price: mockPrice,
        timestamp: Date.now(),
        change24h: (Math.random() - 0.5) * 20, // -10% to +10%
        volume24h: Math.random() * 1000000000 // Random volume
      };

      this.priceCache.set(cacheKey, {
        data: priceData,
        expiry: Date.now() + this.CACHE_DURATION
      });

      return priceData;
    } catch (error) {
      console.error('Error fetching price:', error);
      throw error;
    }
  }

  async getBatchPrices(tokens: string[], chainKey?: string): Promise<Map<string, PriceData>> {
    const prices = new Map<string, PriceData>();
    
    await Promise.all(
      tokens.map(async (token) => {
        try {
          const price = await this.getTokenPrice(token, chainKey);
          prices.set(token, price);
        } catch (error) {
          console.error(`Error fetching price for ${token}:`, error);
        }
      })
    );

    return prices;
  }

  private getMockPrice(tokenSymbol: string): number {
    const basePrices: Record<string, number> = {
      'ETH': 2000,
      'BTC': 45000,
      'MATIC': 0.8,
      'BNB': 300,
      'ARB': 1.2,
      'USDC': 1,
      'USDT': 1,
      'DAI': 1,
      'WBTC': 44800
    };

    const basePrice = basePrices[tokenSymbol] || 100;
    // Add some randomness to simulate price movements
    return basePrice * (0.95 + Math.random() * 0.1);
  }

  clearCache(): void {
    this.priceCache.clear();
  }

  async getHistoricalPrices(
    tokenSymbol: string,
    period: '1h' | '24h' | '7d' | '30d',
    chainKey?: string
  ): Promise<Array<{ timestamp: number; price: number }>> {
    try {
      const currentPrice = await this.getTokenPrice(tokenSymbol, chainKey);
      const periods = {
        '1h': 60,
        '24h': 24 * 60,
        '7d': 7 * 24 * 60,
        '30d': 30 * 24 * 60
      };

      const minutes = periods[period];
      const points = Math.min(100, minutes); // Max 100 data points
      const interval = minutes / points;

      const historicalData = [];
      for (let i = points; i >= 0; i--) {
        const timestamp = Date.now() - (i * interval * 60 * 1000);
        const priceVariation = 1 + (Math.random() - 0.5) * 0.1; // ±5% variation
        const price = currentPrice.price * priceVariation;
        
        historicalData.push({ timestamp, price });
      }

      return historicalData;
    } catch (error) {
      console.error('Error fetching historical prices:', error);
      throw error;
    }
  }
}

export const priceOracle = new PriceOracle();