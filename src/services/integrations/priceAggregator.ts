/**
 * Multi-Source Price Aggregator
 * Aggregates prices from multiple sources with fallbacks and confidence scoring
 */

import { coingeckoService, type CoinGeckoSimplePrice } from './coingeckoService';
import { chainlinkService, type ChainlinkPrice } from './chainlinkService';
import { ethers } from 'ethers';

export interface AggregatedPrice {
  symbol: string;
  price: number;
  sources: PriceSource[];
  primarySource: string;
  confidence: number;
  timestamp: number;
  change24h?: number;
  volume24h?: number;
  marketCap?: number;
}

export interface PriceSource {
  name: string;
  price: number;
  confidence: number;
  timestamp: number;
  weight: number;
}

export interface PriceAggregatorConfig {
  enableChainlink: boolean;
  enableCoinGecko: boolean;
  chainId?: number;
  provider?: ethers.Provider;
  minConfidence?: number;
  useWeightedAverage?: boolean;
}

class PriceAggregator {
  private cache = new Map<string, { data: AggregatedPrice; expiry: number }>();
  private cacheDuration = 30000; // 30 seconds
  
  // Source weights for averaging (higher = more trusted)
  private sourceWeights = {
    chainlink: 1.0,    // Highest weight - decentralized oracle
    coingecko: 0.8,    // High weight - established API
    fallback: 0.5      // Lower weight - fallback sources
  };

  /**
   * Get aggregated price from multiple sources
   */
  async getAggregatedPrice(
    symbol: string,
    config: PriceAggregatorConfig = {
      enableChainlink: true,
      enableCoinGecko: true,
      minConfidence: 0.7,
      useWeightedAverage: true
    }
  ): Promise<AggregatedPrice> {
    const cacheKey = `${symbol}-${config.chainId || 'default'}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && cached.expiry > Date.now()) {
      return cached.data;
    }

    const sources: PriceSource[] = [];
    let change24h: number | undefined;
    let volume24h: number | undefined;
    let marketCap: number | undefined;

    // Fetch from Chainlink (if enabled and provider available)
    if (config.enableChainlink && config.provider && config.chainId) {
      try {
        const chainlinkPrice = await chainlinkService.getPrice(
          symbol,
          config.chainId,
          config.provider
        );

        if (chainlinkPrice) {
          const isRecent = Date.now() / 1000 - chainlinkPrice.updatedAt < 3600; // Less than 1 hour old
          sources.push({
            name: 'chainlink',
            price: chainlinkPrice.price,
            confidence: isRecent ? 1.0 : 0.8,
            timestamp: chainlinkPrice.updatedAt * 1000,
            weight: this.sourceWeights.chainlink
          });
        }
      } catch (error) {
        console.warn(`Chainlink price fetch failed for ${symbol}:`, error);
      }
    }

    // Fetch from CoinGecko (if enabled)
    if (config.enableCoinGecko) {
      try {
        const cgPrices = await coingeckoService.getSimplePrices([symbol]);
        const coinId = coingeckoService.getSymbolToId(symbol);
        
        if (coinId && cgPrices[coinId]) {
          const data = cgPrices[coinId];
          sources.push({
            name: 'coingecko',
            price: data.usd,
            confidence: 0.9,
            timestamp: Date.now(),
            weight: this.sourceWeights.coingecko
          });

          change24h = data.usd_24h_change;
          volume24h = data.usd_24h_vol;
          marketCap = data.usd_market_cap;
        }
      } catch (error) {
        console.warn(`CoinGecko price fetch failed for ${symbol}:`, error);
      }
    }

    if (sources.length === 0) {
      throw new Error(`No price sources available for ${symbol}`);
    }

    // Calculate aggregated price
    let finalPrice: number;
    let primarySource: string;
    let confidence: number;

    if (sources.length === 1) {
      finalPrice = sources[0].price;
      primarySource = sources[0].name;
      confidence = sources[0].confidence;
    } else if (config.useWeightedAverage) {
      // Weighted average based on source weights and confidence
      const totalWeight = sources.reduce((sum, s) => sum + (s.weight * s.confidence), 0);
      finalPrice = sources.reduce(
        (sum, s) => sum + (s.price * s.weight * s.confidence),
        0
      ) / totalWeight;
      
      primarySource = 'aggregated';
      confidence = Math.min(...sources.map(s => s.confidence));
    } else {
      // Use highest confidence source
      const bestSource = sources.reduce((best, current) => 
        current.confidence > best.confidence ? current : best
      );
      finalPrice = bestSource.price;
      primarySource = bestSource.name;
      confidence = bestSource.confidence;
    }

    // Check confidence threshold
    if (config.minConfidence && confidence < config.minConfidence) {
      console.warn(`Price confidence (${confidence}) below threshold (${config.minConfidence}) for ${symbol}`);
    }

    const result: AggregatedPrice = {
      symbol,
      price: finalPrice,
      sources,
      primarySource,
      confidence,
      timestamp: Date.now(),
      change24h,
      volume24h,
      marketCap
    };

    this.cache.set(cacheKey, {
      data: result,
      expiry: Date.now() + this.cacheDuration
    });

    return result;
  }

  /**
   * Get aggregated prices for multiple symbols
   */
  async getBatchPrices(
    symbols: string[],
    config: PriceAggregatorConfig = {
      enableChainlink: true,
      enableCoinGecko: true,
      minConfidence: 0.7,
      useWeightedAverage: true
    }
  ): Promise<Map<string, AggregatedPrice>> {
    const prices = new Map<string, AggregatedPrice>();

    await Promise.all(
      symbols.map(async (symbol) => {
        try {
          const price = await this.getAggregatedPrice(symbol, config);
          prices.set(symbol, price);
        } catch (error) {
          console.error(`Failed to get aggregated price for ${symbol}:`, error);
        }
      })
    );

    return prices;
  }

  /**
   * Compare prices across sources
   */
  async comparePrices(symbol: string, config: PriceAggregatorConfig): Promise<{
    symbol: string;
    sources: PriceSource[];
    spread: number;
    spreadPercentage: number;
    recommendation: string;
  }> {
    const aggregated = await this.getAggregatedPrice(symbol, config);
    
    if (aggregated.sources.length < 2) {
      return {
        symbol,
        sources: aggregated.sources,
        spread: 0,
        spreadPercentage: 0,
        recommendation: 'Insufficient sources for comparison'
      };
    }

    const prices = aggregated.sources.map(s => s.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const spread = maxPrice - minPrice;
    const spreadPercentage = (spread / minPrice) * 100;

    let recommendation: string;
    if (spreadPercentage < 0.5) {
      recommendation = 'Excellent price consistency across sources';
    } else if (spreadPercentage < 2) {
      recommendation = 'Good price consistency';
    } else if (spreadPercentage < 5) {
      recommendation = 'Moderate price variance - verify sources';
    } else {
      recommendation = 'High price variance - use caution';
    }

    return {
      symbol,
      sources: aggregated.sources,
      spread,
      spreadPercentage,
      recommendation
    };
  }

  /**
   * Get price with automatic fallback
   */
  async getPriceWithFallback(
    symbol: string,
    config: PriceAggregatorConfig
  ): Promise<number> {
    try {
      const aggregated = await this.getAggregatedPrice(symbol, config);
      return aggregated.price;
    } catch (error) {
      console.error(`All price sources failed for ${symbol}:`, error);
      throw new Error(`Unable to fetch price for ${symbol}`);
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
    coingeckoService.clearCache();
    chainlinkService.clearCache();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    size: number;
    entries: string[];
  } {
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.keys())
    };
  }
}

export const priceAggregator = new PriceAggregator();
