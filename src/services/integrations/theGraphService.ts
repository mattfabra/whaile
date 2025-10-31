/**
 * The Graph Protocol Integration
 * Queries decentralized subgraphs for on-chain data
 */

export interface GraphQLQuery {
  query: string;
  variables?: Record<string, any>;
}

export interface SubgraphEndpoint {
  name: string;
  url: string;
  chainId: number;
}

export interface TokenData {
  id: string;
  symbol: string;
  name: string;
  decimals: number;
  totalSupply: string;
  tradeVolume: string;
  tradeVolumeUSD: string;
  txCount: string;
}

export interface PairData {
  id: string;
  token0: TokenData;
  token1: TokenData;
  reserve0: string;
  reserve1: string;
  reserveUSD: string;
  volumeUSD: string;
  txCount: string;
}

class TheGraphService {
  private subgraphs: Map<string, SubgraphEndpoint> = new Map();
  private cache = new Map<string, { data: any; expiry: number }>();
  private cacheDuration = 60000; // 1 minute

  constructor() {
    this.initializeSubgraphs();
  }

  private initializeSubgraphs() {
    // Uniswap V2 subgraphs
    this.subgraphs.set('uniswap-v2-mainnet', {
      name: 'Uniswap V2',
      url: 'https://api.thegraph.com/subgraphs/name/uniswap/uniswap-v2',
      chainId: 1
    });

    // Uniswap V3 subgraphs
    this.subgraphs.set('uniswap-v3-mainnet', {
      name: 'Uniswap V3',
      url: 'https://api.thegraph.com/subgraphs/name/uniswap/uniswap-v3',
      chainId: 1
    });

    // Sushiswap
    this.subgraphs.set('sushiswap-mainnet', {
      name: 'Sushiswap',
      url: 'https://api.thegraph.com/subgraphs/name/sushi-labs/sushiswap-ethereum',
      chainId: 1
    });

    // PancakeSwap
    this.subgraphs.set('pancakeswap-bsc', {
      name: 'PancakeSwap',
      url: 'https://api.thegraph.com/subgraphs/name/pancakeswap/exchange',
      chainId: 56
    });

    // QuickSwap (Polygon)
    this.subgraphs.set('quickswap-polygon', {
      name: 'QuickSwap',
      url: 'https://api.thegraph.com/subgraphs/name/sameepsi/quickswap06',
      chainId: 137
    });
  }

  private getCacheKey(subgraphKey: string, query: string): string {
    return `${subgraphKey}-${query}`;
  }

  /**
   * Execute GraphQL query
   */
  async query<T = any>(
    subgraphKey: string,
    graphqlQuery: GraphQLQuery
  ): Promise<T> {
    const cacheKey = this.getCacheKey(subgraphKey, graphqlQuery.query);
    const cached = this.cache.get(cacheKey);
    
    if (cached && cached.expiry > Date.now()) {
      return cached.data as T;
    }

    const endpoint = this.subgraphs.get(subgraphKey);
    if (!endpoint) {
      throw new Error(`Subgraph not found: ${subgraphKey}`);
    }

    try {
      const response = await fetch(endpoint.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(graphqlQuery)
      });

      if (!response.ok) {
        throw new Error(`The Graph API error: ${response.status}`);
      }

      const result = await response.json();

      if (result.errors) {
        throw new Error(`GraphQL errors: ${JSON.stringify(result.errors)}`);
      }

      this.cache.set(cacheKey, {
        data: result.data,
        expiry: Date.now() + this.cacheDuration
      });

      return result.data as T;
    } catch (error) {
      console.error(`Error querying The Graph:`, error);
      throw error;
    }
  }

  /**
   * Get token data from subgraph
   */
  async getTokenData(
    subgraphKey: string,
    tokenAddress: string
  ): Promise<TokenData | null> {
    const query = {
      query: `
        query GetToken($id: ID!) {
          token(id: $id) {
            id
            symbol
            name
            decimals
            totalSupply
            tradeVolume
            tradeVolumeUSD
            txCount
          }
        }
      `,
      variables: {
        id: tokenAddress.toLowerCase()
      }
    };

    try {
      const result = await this.query<{ token: TokenData }>(subgraphKey, query);
      return result.token;
    } catch (error) {
      console.error(`Error fetching token data:`, error);
      return null;
    }
  }

  /**
   * Get pair/pool data
   */
  async getPairData(
    subgraphKey: string,
    pairAddress: string
  ): Promise<PairData | null> {
    const query = {
      query: `
        query GetPair($id: ID!) {
          pair(id: $id) {
            id
            token0 {
              id
              symbol
              name
              decimals
            }
            token1 {
              id
              symbol
              name
              decimals
            }
            reserve0
            reserve1
            reserveUSD
            volumeUSD
            txCount
          }
        }
      `,
      variables: {
        id: pairAddress.toLowerCase()
      }
    };

    try {
      const result = await this.query<{ pair: PairData }>(subgraphKey, query);
      return result.pair;
    } catch (error) {
      console.error(`Error fetching pair data:`, error);
      return null;
    }
  }

  /**
   * Get top tokens by volume
   */
  async getTopTokens(
    subgraphKey: string,
    limit: number = 10
  ): Promise<TokenData[]> {
    const query = {
      query: `
        query GetTopTokens($limit: Int!) {
          tokens(first: $limit, orderBy: tradeVolumeUSD, orderDirection: desc) {
            id
            symbol
            name
            decimals
            totalSupply
            tradeVolume
            tradeVolumeUSD
            txCount
          }
        }
      `,
      variables: {
        limit
      }
    };

    try {
      const result = await this.query<{ tokens: TokenData[] }>(subgraphKey, query);
      return result.tokens;
    } catch (error) {
      console.error(`Error fetching top tokens:`, error);
      return [];
    }
  }

  /**
   * Get top pairs by liquidity
   */
  async getTopPairs(
    subgraphKey: string,
    limit: number = 10
  ): Promise<PairData[]> {
    const query = {
      query: `
        query GetTopPairs($limit: Int!) {
          pairs(first: $limit, orderBy: reserveUSD, orderDirection: desc) {
            id
            token0 {
              id
              symbol
              name
              decimals
            }
            token1 {
              id
              symbol
              name
              decimals
            }
            reserve0
            reserve1
            reserveUSD
            volumeUSD
            txCount
          }
        }
      `,
      variables: {
        limit
      }
    };

    try {
      const result = await this.query<{ pairs: PairData[] }>(subgraphKey, query);
      return result.pairs;
    } catch (error) {
      console.error(`Error fetching top pairs:`, error);
      return [];
    }
  }

  /**
   * Add custom subgraph
   */
  addSubgraph(key: string, endpoint: SubgraphEndpoint): void {
    this.subgraphs.set(key, endpoint);
  }

  /**
   * Get available subgraphs
   */
  getAvailableSubgraphs(): SubgraphEndpoint[] {
    return Array.from(this.subgraphs.values());
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}

export const theGraphService = new TheGraphService();
