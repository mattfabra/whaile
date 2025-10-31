import { ethers } from 'ethers';
import { getNetworkService } from '../wallet/networkService';

export interface LiquidityPool {
  chainId: number;
  address: string;
  token0: string;
  token1: string;
  reserve0: string;
  reserve1: string;
  tvl: string;
  apr: string;
  volume24h: string;
}

export interface AggregatedLiquidity {
  token0: string;
  token1: string;
  pools: LiquidityPool[];
  totalTVL: string;
  bestAPR: {
    chainId: number;
    apr: string;
  };
  bestDepth: {
    chainId: number;
    tvl: string;
  };
}

export interface OptimalRoute {
  chainId: number;
  poolAddress: string;
  amountIn: string;
  amountOut: string;
  priceImpact: string;
  fee: string;
}

class MultiChainLiquidityService {
  private liquidityCache: Map<string, LiquidityPool[]> = new Map();
  private cacheExpiry = 30000; // 30 seconds

  /**
   * Get liquidity pools for a token pair on a specific chain
   */
  async getPools(
    token0: string,
    token1: string,
    chainId: number
  ): Promise<LiquidityPool[]> {
    const cacheKey = `${token0}-${token1}-${chainId}`;
    const cached = this.liquidityCache.get(cacheKey);

    if (cached) {
      return cached;
    }

    // Mock pools - in production, fetch from DEX subgraphs
    const pools = await this.fetchPoolsFromDEX(token0, token1, chainId);
    this.liquidityCache.set(cacheKey, pools);

    return pools;
  }

  /**
   * Get aggregated liquidity across all chains
   */
  async getAggregatedLiquidity(
    token0: string,
    token1: string
  ): Promise<AggregatedLiquidity> {
    const chains = [1, 56, 137, 42161, 10, 8453];
    
    const poolPromises = chains.map(chainId =>
      this.getPools(token0, token1, chainId)
    );

    const poolsPerChain = await Promise.all(poolPromises);
    const allPools = poolsPerChain.flat();

    if (allPools.length === 0) {
      throw new Error('No liquidity pools found');
    }

    // Calculate total TVL
    const totalTVL = allPools.reduce(
      (sum, pool) => sum + parseFloat(pool.tvl),
      0
    ).toFixed(2);

    // Find best APR
    const bestAPR = allPools.reduce((best, current) =>
      parseFloat(current.apr) > parseFloat(best.apr) ? current : best
    );

    // Find best depth (TVL)
    const bestDepth = allPools.reduce((best, current) =>
      parseFloat(current.tvl) > parseFloat(best.tvl) ? current : best
    );

    return {
      token0,
      token1,
      pools: allPools,
      totalTVL,
      bestAPR: {
        chainId: bestAPR.chainId,
        apr: bestAPR.apr
      },
      bestDepth: {
        chainId: bestDepth.chainId,
        tvl: bestDepth.tvl
      }
    };
  }

  /**
   * Find optimal swap route across chains
   */
  async findOptimalRoute(
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    slippage: number = 0.5
  ): Promise<OptimalRoute> {
    const aggregated = await this.getAggregatedLiquidity(tokenIn, tokenOut);
    
    // Calculate expected output for each pool
    const routes = await Promise.all(
      aggregated.pools.map(async pool => {
        const amountOut = this.calculateSwapOutput(
          amountIn,
          pool.reserve0,
          pool.reserve1
        );

        const priceImpact = this.calculatePriceImpact(
          amountIn,
          amountOut,
          pool.reserve0,
          pool.reserve1
        );

        return {
          chainId: pool.chainId,
          poolAddress: pool.address,
          amountIn,
          amountOut,
          priceImpact,
          fee: '0.3' // 0.3% standard fee
        };
      })
    );

    // Find route with best output
    const optimalRoute = routes.reduce((best, current) =>
      parseFloat(current.amountOut) > parseFloat(best.amountOut) ? current : best
    );

    return optimalRoute;
  }

  /**
   * Calculate swap output (constant product formula)
   */
  private calculateSwapOutput(
    amountIn: string,
    reserve0: string,
    reserve1: string
  ): string {
    const amountInBN = ethers.parseUnits(amountIn, 18);
    const reserve0BN = ethers.parseUnits(reserve0, 18);
    const reserve1BN = ethers.parseUnits(reserve1, 18);

    // Apply 0.3% fee
    const amountInWithFee = (amountInBN * 997n) / 1000n;
    
    // x * y = k formula
    const numerator = amountInWithFee * reserve1BN;
    const denominator = reserve0BN + amountInWithFee;
    const amountOut = numerator / denominator;

    return ethers.formatUnits(amountOut, 18);
  }

  /**
   * Calculate price impact
   */
  private calculatePriceImpact(
    amountIn: string,
    amountOut: string,
    reserve0: string,
    reserve1: string
  ): string {
    const spotPrice = parseFloat(reserve1) / parseFloat(reserve0);
    const executionPrice = parseFloat(amountOut) / parseFloat(amountIn);
    
    const impact = ((spotPrice - executionPrice) / spotPrice) * 100;
    return Math.abs(impact).toFixed(2);
  }

  /**
   * Fetch pools from DEX (mock implementation)
   */
  private async fetchPoolsFromDEX(
    token0: string,
    token1: string,
    chainId: number
  ): Promise<LiquidityPool[]> {
    // Mock data - in production, query DEX subgraphs
    const mockPool: LiquidityPool = {
      chainId,
      address: `0x${Math.random().toString(16).substr(2, 40)}`,
      token0,
      token1,
      reserve0: (Math.random() * 1000000).toFixed(2),
      reserve1: (Math.random() * 1000000).toFixed(2),
      tvl: (Math.random() * 5000000).toFixed(2),
      apr: (Math.random() * 100).toFixed(2),
      volume24h: (Math.random() * 1000000).toFixed(2)
    };

    return [mockPool];
  }

  /**
   * Get liquidity recommendations
   */
  async getRecommendations(
    token0: string,
    token1: string
  ): Promise<{
    highestAPR: LiquidityPool;
    lowestRisk: LiquidityPool;
    bestValue: LiquidityPool;
  }> {
    const aggregated = await this.getAggregatedLiquidity(token0, token1);
    
    const highestAPR = aggregated.pools.reduce((best, current) =>
      parseFloat(current.apr) > parseFloat(best.apr) ? current : best
    );

    // Lowest risk = highest TVL
    const lowestRisk = aggregated.pools.reduce((best, current) =>
      parseFloat(current.tvl) > parseFloat(best.tvl) ? current : best
    );

    // Best value = balance of APR and TVL
    const bestValue = aggregated.pools.reduce((best, current) => {
      const bestScore = parseFloat(best.apr) * Math.log10(parseFloat(best.tvl));
      const currentScore = parseFloat(current.apr) * Math.log10(parseFloat(current.tvl));
      return currentScore > bestScore ? current : best;
    });

    return {
      highestAPR,
      lowestRisk,
      bestValue
    };
  }

  /**
   * Clear liquidity cache
   */
  clearCache(): void {
    this.liquidityCache.clear();
  }
}

export const multiChainLiquidityService = new MultiChainLiquidityService();
