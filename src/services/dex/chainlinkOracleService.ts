import { ethers } from 'ethers';

// Chainlink Price Feed ABI (minimal)
const CHAINLINK_AGGREGATOR_ABI = [
  'function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
  'function decimals() external view returns (uint8)'
];

// Chainlink price feed addresses by network and token pair
const CHAINLINK_FEEDS: Record<number, Record<string, string>> = {
  1: { // Ethereum Mainnet
    'ETH/USD': '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419',
    'BTC/USD': '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c',
    'USDC/USD': '0x8fFfFfd4AfB6115b954Bd326cbe7B4BA576818f6',
    'USDT/USD': '0x3E7d1eAB13ad0104d2750B8863b489D65364e32D',
    'LINK/USD': '0x2c1d072e956AFFC0D435Cb7AC38EF18d24d9127c',
    'UNI/USD': '0x553303d460EE0afB37EdFf9bE42922D8FF63220e',
    'MATIC/USD': '0x7bAC85A8a13A4BcD8abb3eB7d6b4d632c5a57676'
  },
  11155111: { // Sepolia Testnet
    'ETH/USD': '0x694AA1769357215DE4FAC081bf1f309aDC325306',
    'BTC/USD': '0x1b44F3514812d835EB1BDB0acB33d3fA3351Ee43',
    'USDC/USD': '0xA2F78ab2355fe2f984D808B5CeE7FD0A93D5270E',
    'LINK/USD': '0xc59E3633BAAC79493d908e63626716e204A45EdF'
  },
  137: { // Polygon
    'MATIC/USD': '0xAB594600376Ec9fD91F8e885dADF0CE036862dE0',
    'ETH/USD': '0xF9680D99D6C9589e2a93a78A04A279e509205945',
    'BTC/USD': '0xc907E116054Ad103354f2D350FD2514433D57F6f',
    'USDC/USD': '0xfE4A8cc5b5B2366C1B58Bea3858e81843581b2F7',
    'USDT/USD': '0x0A6513e40db6EB1b165753AD52E80663aeA50545'
  },
  56: { // BSC
    'BNB/USD': '0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE',
    'ETH/USD': '0x9ef1B8c0E4F7dc8bF5719Ea496883DC6401d5b2e',
    'BTC/USD': '0x264990fbd0A4796A3E3d8E37C4d5F87a3aCa5Ebf',
    'USDT/USD': '0xB97Ad0E74fa7d920791E90258A6E2085088b4320'
  }
};

export interface ChainlinkPrice {
  price: number;
  decimals: number;
  updatedAt: Date;
  confidence: number;
  roundId: string;
}

export class ChainlinkOracleService {
  private provider: ethers.Provider;
  private priceCache = new Map<string, ChainlinkPrice>();
  private cacheExpiry = 60 * 1000; // 1 minute

  constructor(provider: ethers.Provider) {
    this.provider = provider;
  }

  /**
   * Get price feed address for a token pair on current network
   */
  private async getPriceFeedAddress(tokenSymbol: string): Promise<string | null> {
    try {
      const network = await this.provider.getNetwork();
      const chainId = Number(network.chainId);
      
      const feeds = CHAINLINK_FEEDS[chainId];
      if (!feeds) {
        console.log(`No Chainlink feeds configured for chain ${chainId}`);
        return null;
      }

      // Try direct match (e.g., "ETH/USD")
      const pair = `${tokenSymbol.toUpperCase()}/USD`;
      if (feeds[pair]) {
        return feeds[pair];
      }

      return null;
    } catch (error) {
      console.error('Failed to get price feed address:', error);
      return null;
    }
  }

  /**
   * Get price from Chainlink oracle
   */
  async getPrice(tokenSymbol: string): Promise<ChainlinkPrice | null> {
    try {
      // Check cache first
      const cached = this.priceCache.get(tokenSymbol);
      if (cached) {
        const age = Date.now() - cached.updatedAt.getTime();
        if (age < this.cacheExpiry) {
          return cached;
        }
      }

      const feedAddress = await this.getPriceFeedAddress(tokenSymbol);
      if (!feedAddress) {
        return null;
      }

      const priceFeed = new ethers.Contract(
        feedAddress,
        CHAINLINK_AGGREGATOR_ABI,
        this.provider
      );

      // Get latest price data
      const [roundId, answer, , updatedAt] = await priceFeed.latestRoundData();
      const decimals = await priceFeed.decimals();

      // Convert price to regular number
      const price = parseFloat(ethers.formatUnits(answer, decimals));

      // Calculate confidence based on data freshness
      const dataAge = Date.now() / 1000 - Number(updatedAt);
      const confidence = dataAge < 3600 ? 1.0 : // Fresh (< 1 hour)
                        dataAge < 7200 ? 0.9 :  // Recent (< 2 hours)
                        dataAge < 86400 ? 0.7 : // Old (< 1 day)
                        0.5;                     // Very old

      const priceData: ChainlinkPrice = {
        price,
        decimals: Number(decimals),
        updatedAt: new Date(Number(updatedAt) * 1000),
        confidence,
        roundId: roundId.toString()
      };

      // Update cache
      this.priceCache.set(tokenSymbol, priceData);

      return priceData;
    } catch (error) {
      console.error(`Failed to get Chainlink price for ${tokenSymbol}:`, error);
      return null;
    }
  }

  /**
   * Get prices for multiple tokens
   */
  async getPrices(tokenSymbols: string[]): Promise<Map<string, ChainlinkPrice>> {
    const results = new Map<string, ChainlinkPrice>();
    
    await Promise.all(
      tokenSymbols.map(async (symbol) => {
        const price = await this.getPrice(symbol);
        if (price) {
          results.set(symbol, price);
        }
      })
    );

    return results;
  }

  /**
   * Check if price feed is available for a token
   */
  async isPriceFeedAvailable(tokenSymbol: string): Promise<boolean> {
    const feedAddress = await this.getPriceFeedAddress(tokenSymbol);
    return feedAddress !== null;
  }

  /**
   * Clear price cache
   */
  clearCache(): void {
    this.priceCache.clear();
  }
}
