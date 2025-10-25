import { ethers } from 'ethers';
import ChainlinkAggregatorV3ABI from '@/contracts/abis/ChainlinkAggregatorV3.json';

interface ChainlinkFeed {
  address: string;
  decimals: number;
  description: string;
}

interface PriceResult {
  price: number;
  timestamp: number;
  roundId: string;
}

/**
 * Chainlink Price Feed addresses by network and trading pair
 * Source: https://docs.chain.link/data-feeds/price-feeds/addresses
 */
const CHAINLINK_FEEDS: Record<number, Record<string, ChainlinkFeed>> = {
  // Ethereum Mainnet
  1: {
    'ETH/USD': { address: '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419', decimals: 8, description: 'ETH / USD' },
    'BTC/USD': { address: '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c', decimals: 8, description: 'BTC / USD' },
    'USDC/USD': { address: '0x8fFfFfd4AfB6115b954Bd326cbe7B4BA576818f6', decimals: 8, description: 'USDC / USD' },
    'USDT/USD': { address: '0x3E7d1eAB13ad0104d2750B8863b489D65364e32D', decimals: 8, description: 'USDT / USD' },
    'DAI/USD': { address: '0xAed0c38402a5d19df6E4c03F4E2DceD6e29c1ee9', decimals: 8, description: 'DAI / USD' },
    'LINK/USD': { address: '0x2c1d072e956AFFC0D435Cb7AC38EF18d24d9127c', decimals: 8, description: 'LINK / USD' }
  },
  // Sepolia Testnet
  11155111: {
    'ETH/USD': { address: '0x694AA1769357215DE4FAC081bf1f309aDC325306', decimals: 8, description: 'ETH / USD' },
    'BTC/USD': { address: '0x1b44F3514812d835EB1BDB0acB33d3fA3351Ee43', decimals: 8, description: 'BTC / USD' },
    'USDC/USD': { address: '0xA2F78ab2355fe2f984D808B5CeE7FD0A93D5270E', decimals: 8, description: 'USDC / USD' },
    'LINK/USD': { address: '0xc59E3633BAAC79493d908e63626716e204A45EdF', decimals: 8, description: 'LINK / USD' }
  },
  // Polygon Mainnet
  137: {
    'ETH/USD': { address: '0xF9680D99D6C9589e2a93a78A04A279e509205945', decimals: 8, description: 'ETH / USD' },
    'BTC/USD': { address: '0xc907E116054Ad103354f2D350FD2514433D57F6f', decimals: 8, description: 'BTC / USD' },
    'USDC/USD': { address: '0xfE4A8cc5b5B2366C1B58Bea3858e81843581b2F7', decimals: 8, description: 'USDC / USD' },
    'USDT/USD': { address: '0x0A6513e40db6EB1b165753AD52E80663aeA50545', decimals: 8, description: 'USDT / USD' },
    'DAI/USD': { address: '0x4746DeC9e833A82EC7C2C1356372CcF2cfcD2F3D', decimals: 8, description: 'DAI / USD' }
  },
  // BSC Mainnet
  56: {
    'ETH/USD': { address: '0x9ef1B8c0E4F7dc8bF5719Ea496883DC6401d5b2e', decimals: 8, description: 'ETH / USD' },
    'BTC/USD': { address: '0x264990fbd0A4796A3E3d8E37C4d5F87a3aCa5Ebf', decimals: 8, description: 'BTC / USD' },
    'USDC/USD': { address: '0x51597f405303C4377E36123cBc172b13269EA163', decimals: 8, description: 'USDC / USD' },
    'USDT/USD': { address: '0xB97Ad0E74fa7d920791E90258A6E2085088b4320', decimals: 8, description: 'USDT / USD' },
    'DAI/USD': { address: '0x132d3C0B1D2cEa0BC552588063bdBb210FDeecfA', decimals: 8, description: 'DAI / USD' }
  }
};

class ChainlinkPriceService {
  private cache: Map<string, { price: PriceResult; expiresAt: number }> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private readonly MAX_PRICE_AGE = 60 * 60; // 1 hour in seconds

  /**
   * Get price feed for a token pair
   */
  private getFeed(symbol: string, chainId: number): ChainlinkFeed | null {
    const chainFeeds = CHAINLINK_FEEDS[chainId];
    if (!chainFeeds) return null;

    // Try direct lookup (e.g., "ETH/USD")
    const pair = `${symbol.toUpperCase()}/USD`;
    const feed = chainFeeds[pair];
    
    // Special case for WETH -> ETH
    if (!feed && symbol.toUpperCase() === 'WETH') {
      return chainFeeds['ETH/USD'];
    }
    
    // Special case for WBTC -> BTC
    if (!feed && symbol.toUpperCase() === 'WBTC') {
      return chainFeeds['BTC/USD'];
    }

    return feed || null;
  }

  /**
   * Get token price from Chainlink oracle
   */
  async getPrice(
    symbol: string, 
    chainId: number,
    provider?: ethers.Provider
  ): Promise<PriceResult | null> {
    try {
      // Check cache first
      const cacheKey = `${symbol}-${chainId}`;
      const cached = this.cache.get(cacheKey);
      if (cached && Date.now() < cached.expiresAt) {
        console.log(`📊 [Chainlink] Cache hit for ${symbol} on chain ${chainId}`);
        return cached.price;
      }

      // Get feed address
      const feed = this.getFeed(symbol, chainId);
      if (!feed) {
        console.log(`📊 [Chainlink] No feed available for ${symbol} on chain ${chainId}`);
        return null;
      }

      // If no provider, can't fetch on-chain data
      if (!provider) {
        console.log(`📊 [Chainlink] No provider available for ${symbol}`);
        return null;
      }

      // Create contract instance
      const contract = new ethers.Contract(
        feed.address,
        ChainlinkAggregatorV3ABI,
        provider
      );

      // Fetch latest round data
      const [roundId, answer, , updatedAt] = await contract.latestRoundData();

      // Validate price age (must be < 1 hour old)
      const now = Math.floor(Date.now() / 1000);
      const priceAge = now - Number(updatedAt);
      
      if (priceAge > this.MAX_PRICE_AGE) {
        console.warn(`⚠️ [Chainlink] Price for ${symbol} is too old: ${priceAge}s`);
        return null;
      }

      // Convert price to decimal (Chainlink uses 8 decimals)
      const price = Number(answer) / Math.pow(10, feed.decimals);

      const result: PriceResult = {
        price,
        timestamp: Number(updatedAt),
        roundId: roundId.toString()
      };

      // Cache the result
      this.cache.set(cacheKey, {
        price: result,
        expiresAt: Date.now() + this.CACHE_DURATION
      });

      console.log(`✅ [Chainlink] Got price for ${symbol}: $${price.toFixed(2)} (age: ${priceAge}s)`);
      return result;

    } catch (error) {
      console.error(`❌ [Chainlink] Error fetching price for ${symbol}:`, error);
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
  ): Promise<Map<string, PriceResult>> {
    const results = new Map<string, PriceResult>();
    
    const promises = symbols.map(async (symbol) => {
      const price = await this.getPrice(symbol, chainId, provider);
      if (price) {
        results.set(symbol, price);
      }
    });

    await Promise.all(promises);
    return results;
  }

  /**
   * Check if a price feed is available for a token
   */
  isFeedAvailable(symbol: string, chainId: number): boolean {
    return this.getFeed(symbol, chainId) !== null;
  }

  /**
   * Get all available feeds for a chain
   */
  getAvailableFeeds(chainId: number): string[] {
    const chainFeeds = CHAINLINK_FEEDS[chainId];
    return chainFeeds ? Object.keys(chainFeeds) : [];
  }

  /**
   * Clear the price cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}

export const chainlinkPriceService = new ChainlinkPriceService();
