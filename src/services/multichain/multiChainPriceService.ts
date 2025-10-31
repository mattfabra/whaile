import { ethers } from 'ethers';
import { getNetworkService } from '../wallet/networkService';

export interface TokenPrice {
  token: string;
  chainId: number;
  price: string; // USD price
  priceChange24h: string;
  volume24h: string;
  lastUpdate: number;
}

export interface MultiChainPrice {
  token: string;
  prices: TokenPrice[];
  averagePrice: string;
  bestPrice: {
    chainId: number;
    price: string;
  };
}

class MultiChainPriceService {
  private priceCache: Map<string, TokenPrice> = new Map();
  private cacheExpiry = 60000; // 1 minute

  /**
   * Get token price on a specific chain
   */
  async getPrice(token: string, chainId: number): Promise<TokenPrice | null> {
    const cacheKey = `${token}-${chainId}`;
    const cached = this.priceCache.get(cacheKey);

    if (cached && Date.now() - cached.lastUpdate < this.cacheExpiry) {
      return cached;
    }

    // In production, fetch from price oracle or DEX
    const price = await this.fetchPriceFromOracle(token, chainId);
    
    if (price) {
      this.priceCache.set(cacheKey, price);
    }

    return price;
  }

  /**
   * Get token prices across all chains
   */
  async getMultiChainPrice(token: string): Promise<MultiChainPrice> {
    const chains = [1, 56, 137, 42161, 10, 8453]; // Ethereum, BSC, Polygon, Arbitrum, Optimism, Base
    
    const pricePromises = chains.map(chainId => 
      this.getPrice(token, chainId)
    );

    const prices = (await Promise.all(pricePromises)).filter(
      (p): p is TokenPrice => p !== null
    );

    if (prices.length === 0) {
      throw new Error('No prices available');
    }

    // Calculate average price
    const totalPrice = prices.reduce(
      (sum, p) => sum + parseFloat(p.price),
      0
    );
    const averagePrice = (totalPrice / prices.length).toFixed(2);

    // Find best price
    const bestPrice = prices.reduce((best, current) => {
      return parseFloat(current.price) > parseFloat(best.price) ? current : best;
    });

    return {
      token,
      prices,
      averagePrice,
      bestPrice: {
        chainId: bestPrice.chainId,
        price: bestPrice.price
      }
    };
  }

  /**
   * Compare prices across chains
   */
  async comparePrices(token: string): Promise<{
    highest: TokenPrice;
    lowest: TokenPrice;
    spread: string;
    arbitrageOpportunity: boolean;
  }> {
    const multiChainPrice = await this.getMultiChainPrice(token);
    
    const highest = multiChainPrice.prices.reduce((max, p) =>
      parseFloat(p.price) > parseFloat(max.price) ? p : max
    );

    const lowest = multiChainPrice.prices.reduce((min, p) =>
      parseFloat(p.price) < parseFloat(min.price) ? p : min
    );

    const spread = (
      ((parseFloat(highest.price) - parseFloat(lowest.price)) / parseFloat(lowest.price)) * 100
    ).toFixed(2);

    // Arbitrage opportunity if spread > 1%
    const arbitrageOpportunity = parseFloat(spread) > 1.0;

    return {
      highest,
      lowest,
      spread,
      arbitrageOpportunity
    };
  }

  /**
   * Get best execution price across chains
   */
  async getBestExecution(
    token: string,
    amount: string,
    side: 'buy' | 'sell'
  ): Promise<{
    chainId: number;
    price: string;
    expectedOutput: string;
    savings: string;
  }> {
    const multiChainPrice = await this.getMultiChainPrice(token);
    
    // For buy, find lowest price; for sell, find highest price
    const bestPrice = side === 'buy'
      ? multiChainPrice.prices.reduce((min, p) =>
          parseFloat(p.price) < parseFloat(min.price) ? p : min
        )
      : multiChainPrice.prices.reduce((max, p) =>
          parseFloat(p.price) > parseFloat(max.price) ? p : max
        );

    const amountNum = parseFloat(amount);
    const expectedOutput = (amountNum * parseFloat(bestPrice.price)).toFixed(6);
    
    // Calculate savings vs average
    const averageOutput = (amountNum * parseFloat(multiChainPrice.averagePrice)).toFixed(6);
    const savings = Math.abs(parseFloat(expectedOutput) - parseFloat(averageOutput)).toFixed(6);

    return {
      chainId: bestPrice.chainId,
      price: bestPrice.price,
      expectedOutput,
      savings
    };
  }

  /**
   * Fetch price from oracle (mock implementation)
   */
  private async fetchPriceFromOracle(
    token: string,
    chainId: number
  ): Promise<TokenPrice | null> {
    // Mock prices - in production, fetch from Chainlink, Uniswap, etc.
    const basePrices: Record<string, number> = {
      'ETH': 2500,
      'WETH': 2500,
      'BTC': 45000,
      'WBTC': 45000,
      'USDC': 1.00,
      'USDT': 1.00,
      'DAI': 1.00,
      'WHAILE': 0.50
    };

    const basePrice = basePrices[token.toUpperCase()];
    if (!basePrice) return null;

    // Add some variance per chain (±0.5%)
    const variance = (Math.random() - 0.5) * 0.01;
    const price = (basePrice * (1 + variance)).toFixed(2);

    return {
      token,
      chainId,
      price,
      priceChange24h: ((Math.random() - 0.5) * 10).toFixed(2),
      volume24h: (Math.random() * 1000000).toFixed(0),
      lastUpdate: Date.now()
    };
  }

  /**
   * Subscribe to price updates
   */
  subscribeToPrices(
    token: string,
    chainIds: number[],
    callback: (prices: TokenPrice[]) => void
  ): () => void {
    const interval = setInterval(async () => {
      const prices = await Promise.all(
        chainIds.map(chainId => this.getPrice(token, chainId))
      );
      callback(prices.filter((p): p is TokenPrice => p !== null));
    }, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }

  /**
   * Clear price cache
   */
  clearCache(): void {
    this.priceCache.clear();
  }
}

export const multiChainPriceService = new MultiChainPriceService();
