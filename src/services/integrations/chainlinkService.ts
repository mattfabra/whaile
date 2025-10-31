/**
 * Chainlink Price Feeds Integration
 * Provides decentralized price feeds from Chainlink oracles
 */

import { ethers } from 'ethers';

export interface ChainlinkPriceFeed {
  address: string;
  symbol: string;
  decimals: number;
  description: string;
}

export interface ChainlinkPrice {
  price: number;
  decimals: number;
  updatedAt: number;
  roundId: string;
  source: 'chainlink';
}

// Chainlink Price Feed ABI
const PRICE_FEED_ABI = [
  'function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
  'function decimals() view returns (uint8)',
  'function description() view returns (string)'
];

class ChainlinkService {
  private feeds: Map<number, Map<string, ChainlinkPriceFeed>> = new Map();
  private cache = new Map<string, { data: ChainlinkPrice; expiry: number }>();
  private cacheDuration = 60000; // 1 minute

  constructor() {
    this.initializeFeeds();
  }

  private initializeFeeds() {
    // Ethereum Mainnet (Chain ID: 1)
    this.feeds.set(1, new Map([
      ['ETH/USD', { address: '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419', symbol: 'ETH', decimals: 8, description: 'ETH / USD' }],
      ['BTC/USD', { address: '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c', symbol: 'BTC', decimals: 8, description: 'BTC / USD' }],
      ['LINK/USD', { address: '0x2c1d072e956AFFC0D435Cb7AC38EF18d24d9127c', symbol: 'LINK', decimals: 8, description: 'LINK / USD' }],
      ['USDC/USD', { address: '0x8fFfFfd4AfB6115b954Bd326cbe7B4BA576818f6', symbol: 'USDC', decimals: 8, description: 'USDC / USD' }],
      ['USDT/USD', { address: '0x3E7d1eAB13ad0104d2750B8863b489D65364e32D', symbol: 'USDT', decimals: 8, description: 'USDT / USD' }],
      ['DAI/USD', { address: '0xAed0c38402a5d19df6E4c03F4E2DceD6e29c1ee9', symbol: 'DAI', decimals: 8, description: 'DAI / USD' }],
      ['AAVE/USD', { address: '0x547a514d5e3769680Ce22B2361c10Ea13619e8a9', symbol: 'AAVE', decimals: 8, description: 'AAVE / USD' }],
      ['UNI/USD', { address: '0x553303d460EE0afB37EdFf9bE42922D8FF63220e', symbol: 'UNI', decimals: 8, description: 'UNI / USD' }],
    ]));

    // Polygon Mainnet (Chain ID: 137)
    this.feeds.set(137, new Map([
      ['MATIC/USD', { address: '0xAB594600376Ec9fD91F8e885dADF0CE036862dE0', symbol: 'MATIC', decimals: 8, description: 'MATIC / USD' }],
      ['ETH/USD', { address: '0xF9680D99D6C9589e2a93a78A04A279e509205945', symbol: 'ETH', decimals: 8, description: 'ETH / USD' }],
      ['BTC/USD', { address: '0xc907E116054Ad103354f2D350FD2514433D57F6f', symbol: 'BTC', decimals: 8, description: 'BTC / USD' }],
      ['LINK/USD', { address: '0xd9FFdb71EbE7496cC440152d43986Aae0AB76665', symbol: 'LINK', decimals: 8, description: 'LINK / USD' }],
    ]));

    // BSC Mainnet (Chain ID: 56)
    this.feeds.set(56, new Map([
      ['BNB/USD', { address: '0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE', symbol: 'BNB', decimals: 8, description: 'BNB / USD' }],
      ['ETH/USD', { address: '0x9ef1B8c0E4F7dc8bF5719Ea496883DC6401d5b2e', symbol: 'ETH', decimals: 8, description: 'ETH / USD' }],
      ['BTC/USD', { address: '0x264990fbd0A4796A3E3d8E37C4d5F87a3aCa5Ebf', symbol: 'BTC', decimals: 8, description: 'BTC / USD' }],
    ]));

    // Arbitrum One (Chain ID: 42161)
    this.feeds.set(42161, new Map([
      ['ETH/USD', { address: '0x639Fe6ab55C921f74e7fac1ee960C0B6293ba612', symbol: 'ETH', decimals: 8, description: 'ETH / USD' }],
      ['BTC/USD', { address: '0x6ce185860a4963106506C203335A2910413708e9', symbol: 'BTC', decimals: 8, description: 'BTC / USD' }],
      ['LINK/USD', { address: '0x86E53CF1B870786351Da77A57575e79CB55812CB', symbol: 'LINK', decimals: 8, description: 'LINK / USD' }],
    ]));
  }

  private getCacheKey(chainId: number, symbol: string): string {
    return `${chainId}-${symbol.toUpperCase()}`;
  }

  /**
   * Get price from Chainlink feed
   */
  async getPrice(
    symbol: string,
    chainId: number,
    provider: ethers.Provider
  ): Promise<ChainlinkPrice | null> {
    const cacheKey = this.getCacheKey(chainId, symbol);
    const cached = this.cache.get(cacheKey);
    
    if (cached && cached.expiry > Date.now()) {
      return cached.data;
    }

    try {
      const feedKey = `${symbol.toUpperCase()}/USD`;
      const chainFeeds = this.feeds.get(chainId);
      const feed = chainFeeds?.get(feedKey);

      if (!feed) {
        console.warn(`No Chainlink feed found for ${symbol} on chain ${chainId}`);
        return null;
      }

      const priceFeed = new ethers.Contract(
        feed.address,
        PRICE_FEED_ABI,
        provider
      );

      const [roundId, answer, , updatedAt] = await priceFeed.latestRoundData();
      const decimals = await priceFeed.decimals();

      const price = Number(answer) / Math.pow(10, decimals);
      
      const result: ChainlinkPrice = {
        price,
        decimals,
        updatedAt: Number(updatedAt),
        roundId: roundId.toString(),
        source: 'chainlink'
      };

      this.cache.set(cacheKey, {
        data: result,
        expiry: Date.now() + this.cacheDuration
      });

      return result;
    } catch (error) {
      console.error(`Error fetching Chainlink price for ${symbol}:`, error);
      return null;
    }
  }

  /**
   * Get multiple prices in batch
   */
  async getBatchPrices(
    symbols: string[],
    chainId: number,
    provider: ethers.Provider
  ): Promise<Map<string, ChainlinkPrice>> {
    const prices = new Map<string, ChainlinkPrice>();

    await Promise.all(
      symbols.map(async (symbol) => {
        const price = await this.getPrice(symbol, chainId, provider);
        if (price) {
          prices.set(symbol, price);
        }
      })
    );

    return prices;
  }

  /**
   * Check if feed exists for symbol on chain
   */
  hasFeed(symbol: string, chainId: number): boolean {
    const feedKey = `${symbol.toUpperCase()}/USD`;
    const chainFeeds = this.feeds.get(chainId);
    return chainFeeds?.has(feedKey) ?? false;
  }

  /**
   * Get all available feeds for a chain
   */
  getAvailableFeeds(chainId: number): ChainlinkPriceFeed[] {
    const chainFeeds = this.feeds.get(chainId);
    return chainFeeds ? Array.from(chainFeeds.values()) : [];
  }

  /**
   * Add custom feed
   */
  addFeed(
    chainId: number,
    symbol: string,
    feedAddress: string,
    decimals: number = 8
  ): void {
    const feedKey = `${symbol.toUpperCase()}/USD`;
    let chainFeeds = this.feeds.get(chainId);
    
    if (!chainFeeds) {
      chainFeeds = new Map();
      this.feeds.set(chainId, chainFeeds);
    }

    chainFeeds.set(feedKey, {
      address: feedAddress,
      symbol: symbol.toUpperCase(),
      decimals,
      description: `${symbol.toUpperCase()} / USD`
    });
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}

export const chainlinkService = new ChainlinkService();
