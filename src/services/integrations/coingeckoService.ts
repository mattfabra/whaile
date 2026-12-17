/**
 * CoinGecko API Integration Service
 * Provides real-time cryptocurrency price data from CoinGecko
 */

export interface CoinGeckoPrice {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  price_change_24h: number;
  price_change_percentage_24h: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number | null;
  ath: number;
  atl: number;
  last_updated: string;
  image?: string;
}

export interface CoinGeckoHistoricalData {
  prices: [number, number][];
  market_caps: [number, number][];
  total_volumes: [number, number][];
}

export interface CoinGeckoSimplePrice {
  [key: string]: {
    usd: number;
    usd_24h_change: number;
    usd_market_cap: number;
    usd_24h_vol: number;
  };
}

class CoinGeckoService {
  private baseUrl = 'https://api.coingecko.com/api/v3';
  private cache = new Map<string, { data: any; expiry: number }>();
  private cacheDuration = 30000; // 30 seconds
  private requestQueue: Promise<any>[] = [];
  private maxConcurrentRequests = 5;

  // Symbol to CoinGecko ID mapping
  private symbolToId: Record<string, string> = {
    'BTC': 'bitcoin',
    'ETH': 'ethereum',
    'USDT': 'tether',
    'USDC': 'usd-coin',
    'BNB': 'binancecoin',
    'XRP': 'ripple',
    'SOL': 'solana',
    'ADA': 'cardano',
    'DOGE': 'dogecoin',
    'DOT': 'polkadot',
    'MATIC': 'matic-network',
    'AVAX': 'avalanche-2',
    'LINK': 'chainlink',
    'UNI': 'uniswap',
    'LTC': 'litecoin',
    'TRX': 'tron',
    'SUI': 'sui',
    'ENA': 'ethena',
    'RENDER': 'render-token',
    'RNDR': 'render-token',
    'WUNI': 'uniswap',
    'XLM': 'stellar',
    'XMR': 'monero',
    'ATOM': 'cosmos',
    'AAVE': 'aave',
    'DAI': 'dai',
    'WBTC': 'wrapped-bitcoin',
    'SHIB': 'shiba-inu',
    'LEO': 'leo-token',
    'TON': 'the-open-network',
  };

  private getCacheKey(key: string): string {
    return key.toLowerCase();
  }

  private getFromCache<T>(key: string): T | null {
    const cacheKey = this.getCacheKey(key);
    const cached = this.cache.get(cacheKey);
    
    if (cached && cached.expiry > Date.now()) {
      return cached.data as T;
    }
    
    return null;
  }

  private setCache(key: string, data: any): void {
    const cacheKey = this.getCacheKey(key);
    this.cache.set(cacheKey, {
      data,
      expiry: Date.now() + this.cacheDuration
    });
  }

  private async queueRequest<T>(requestFn: () => Promise<T>): Promise<T> {
    while (this.requestQueue.length >= this.maxConcurrentRequests) {
      await Promise.race(this.requestQueue);
    }

    const promise = requestFn().finally(() => {
      const index = this.requestQueue.indexOf(promise);
      if (index > -1) {
        this.requestQueue.splice(index, 1);
      }
    });

    this.requestQueue.push(promise);
    return promise;
  }

  /**
   * Get simple price for multiple coins
   */
  async getSimplePrices(symbols: string[]): Promise<CoinGeckoSimplePrice> {
    const cacheKey = `simple-prices-${symbols.join(',')}`;
    const cached = this.getFromCache<CoinGeckoSimplePrice>(cacheKey);
    if (cached) return cached;

    const ids = symbols
      .map(s => this.symbolToId[s.toUpperCase()])
      .filter(Boolean)
      .join(',');

    if (!ids) {
      throw new Error('No valid coin IDs found for symbols');
    }

    return this.queueRequest(async () => {
      const url = `${this.baseUrl}/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true&include_market_cap=true&include_24hr_vol=true`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      this.setCache(cacheKey, data);
      return data;
    });
  }

  /**
   * Get detailed market data for coins
   */
  async getMarketData(symbols: string[]): Promise<CoinGeckoPrice[]> {
    const cacheKey = `market-data-${symbols.join(',')}`;
    const cached = this.getFromCache<CoinGeckoPrice[]>(cacheKey);
    if (cached) return cached;

    const ids = symbols
      .map(s => this.symbolToId[s.toUpperCase()])
      .filter(Boolean)
      .join(',');

    if (!ids) {
      throw new Error('No valid coin IDs found for symbols');
    }

    return this.queueRequest(async () => {
      const url = `${this.baseUrl}/coins/markets?vs_currency=usd&ids=${ids}&order=market_cap_desc&sparkline=false&price_change_percentage=24h`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      this.setCache(cacheKey, data);
      return data;
    });
  }

  /**
   * Get historical price data
   */
  async getHistoricalData(
    symbol: string,
    days: number = 7
  ): Promise<CoinGeckoHistoricalData> {
    const cacheKey = `historical-${symbol}-${days}`;
    const cached = this.getFromCache<CoinGeckoHistoricalData>(cacheKey);
    if (cached) return cached;

    const coinId = this.symbolToId[symbol.toUpperCase()];
    if (!coinId) {
      throw new Error(`Unknown symbol: ${symbol}`);
    }

    return this.queueRequest(async () => {
      const url = `${this.baseUrl}/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      this.setCache(cacheKey, data);
      return data;
    });
  }

  /**
   * Get single coin price
   */
  async getCoinPrice(symbol: string): Promise<number> {
    const prices = await this.getSimplePrices([symbol]);
    const coinId = this.symbolToId[symbol.toUpperCase()];
    
    if (!coinId || !prices[coinId]) {
      throw new Error(`Price not found for symbol: ${symbol}`);
    }

    return prices[coinId].usd;
  }

  /**
   * Search for coins
   */
  async searchCoins(query: string): Promise<any[]> {
    const cacheKey = `search-${query}`;
    const cached = this.getFromCache<any[]>(cacheKey);
    if (cached) return cached;

    return this.queueRequest(async () => {
      const url = `${this.baseUrl}/search?query=${encodeURIComponent(query)}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      this.setCache(cacheKey, data.coins);
      return data.coins;
    });
  }

  /**
   * Get trending coins
   */
  async getTrendingCoins(): Promise<any[]> {
    const cacheKey = 'trending-coins';
    const cached = this.getFromCache<any[]>(cacheKey);
    if (cached) return cached;

    return this.queueRequest(async () => {
      const url = `${this.baseUrl}/search/trending`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      this.setCache(cacheKey, data.coins);
      return data.coins;
    });
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get symbol to ID mapping
   */
  getSymbolToId(symbol: string): string | undefined {
    return this.symbolToId[symbol.toUpperCase()];
  }

  /**
   * Add custom symbol mapping
   */
  addSymbolMapping(symbol: string, coinId: string): void {
    this.symbolToId[symbol.toUpperCase()] = coinId;
  }
}

export const coingeckoService = new CoinGeckoService();
