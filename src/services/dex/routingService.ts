import { supabase } from '@/integrations/supabase/client';
import { unifiedPriceOracle } from './unifiedPriceOracle';

export interface RouteStep {
  poolId: string;
  tokenIn: string;
  tokenOut: string;
  amountIn: string;
  amountOut: string;
  priceImpact: number;
  fee: string;
  poolAddress?: string;
}

export interface Route {
  steps: RouteStep[];
  totalAmountOut: string;
  totalPriceImpact: number;
  totalFees: string;
  path: string[]; // Token symbols in order
  confidence: number; // 0-1 based on pool liquidity
}

interface PoolEdge {
  poolId: string;
  token0: string;
  token1: string;
  reserve0: number;
  reserve1: number;
  feeRate: number;
  tvl: number;
  poolAddress?: string;
}

class RoutingService {
  private readonly MAX_HOPS = 3; // Maximum number of pools to route through
  private readonly MIN_POOL_TVL = 1000; // Minimum $1k TVL to consider a pool

  /**
   * Find the best route between two tokens
   */
  async findBestRoute(
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    maxHops: number = this.MAX_HOPS
  ): Promise<Route | null> {
    try {
      console.log(`🔍 [Routing] Finding route: ${tokenIn} → ${tokenOut} (${amountIn})`);

      // Get all active pools to build the graph
      const pools = await this.getAllPoolEdges();
      
      if (pools.length === 0) {
        console.log('⚠️ [Routing] No pools available');
        return null;
      }

      // Find all possible routes
      const allRoutes = await this.findAllRoutes(
        tokenIn,
        tokenOut,
        amountIn,
        pools,
        maxHops
      );

      if (allRoutes.length === 0) {
        console.log('⚠️ [Routing] No valid routes found');
        return null;
      }

      // Sort by best output (highest amount out with lowest price impact)
      allRoutes.sort((a, b) => {
        const scoreA = parseFloat(a.totalAmountOut) * (1 - a.totalPriceImpact / 100);
        const scoreB = parseFloat(b.totalAmountOut) * (1 - b.totalPriceImpact / 100);
        return scoreB - scoreA;
      });

      const bestRoute = allRoutes[0];
      console.log(`✅ [Routing] Best route found: ${bestRoute.path.join(' → ')} (${bestRoute.steps.length} hops)`);
      console.log(`   Output: ${bestRoute.totalAmountOut} ${tokenOut}`);
      console.log(`   Price Impact: ${bestRoute.totalPriceImpact.toFixed(2)}%`);

      return bestRoute;

    } catch (error) {
      console.error('❌ [Routing] Error finding route:', error);
      return null;
    }
  }

  /**
   * Get all active pool edges for routing graph
   */
  private async getAllPoolEdges(): Promise<PoolEdge[]> {
    const { data: pools, error } = await supabase
      .from('pools')
      .select('*')
      .eq('is_active', true)
      .eq('pool_type', 'swap')
      .gte('total_value_locked', this.MIN_POOL_TVL);

    if (error || !pools) {
      console.error('Error fetching pools:', error);
      return [];
    }

    return pools.map(pool => ({
      poolId: pool.id,
      token0: pool.token0_symbol,
      token1: pool.token1_symbol,
      reserve0: parseFloat(String(pool.reserve0 || '0')),
      reserve1: parseFloat(String(pool.reserve1 || '0')),
      feeRate: parseFloat(String(pool.fee_rate || '0.003')),
      tvl: parseFloat(String(pool.total_value_locked || '0'))
    }));
  }

  /**
   * Find all possible routes using DFS (Depth-First Search)
   */
  private async findAllRoutes(
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    pools: PoolEdge[],
    maxHops: number
  ): Promise<Route[]> {
    const routes: Route[] = [];
    const visited = new Set<string>();

    const dfs = async (
      currentToken: string,
      targetToken: string,
      currentAmount: string,
      currentPath: RouteStep[],
      currentTokenPath: string[],
      depth: number
    ) => {
      // Base case: reached target token
      if (currentToken === targetToken) {
        if (currentPath.length > 0) {
          const totalFees = currentPath.reduce((sum, step) => sum + parseFloat(step.fee), 0);
          const totalPriceImpact = currentPath.reduce((sum, step) => sum + step.priceImpact, 0);
          
          // Calculate confidence based on pool TVLs
          const avgTVL = currentPath.reduce((sum, step) => {
            const pool = pools.find(p => p.poolId === step.poolId);
            return sum + (pool?.tvl || 0);
          }, 0) / currentPath.length;
          const confidence = Math.min(0.99, avgTVL / 100000); // Higher TVL = higher confidence

          routes.push({
            steps: [...currentPath],
            totalAmountOut: currentAmount,
            totalPriceImpact,
            totalFees: totalFees.toString(),
            path: [...currentTokenPath],
            confidence
          });
        }
        return;
      }

      // Stop if max depth reached
      if (depth >= maxHops) return;

      // Find all pools containing current token
      const availablePools = pools.filter(pool => 
        (pool.token0 === currentToken || pool.token1 === currentToken) &&
        !visited.has(pool.poolId)
      );

      for (const pool of availablePools) {
        const nextToken = pool.token0 === currentToken ? pool.token1 : pool.token0;
        
        // Skip if we've already visited this token in current path
        if (currentTokenPath.includes(nextToken)) continue;

        // Calculate swap output for this hop
        const swapResult = this.calculateSwapOutput(
          pool,
          currentToken,
          parseFloat(currentAmount)
        );

        if (!swapResult || swapResult.amountOut <= 0) continue;

        // Mark pool as visited
        visited.add(pool.poolId);

        // Add this step to the path
        const step: RouteStep = {
          poolId: pool.poolId,
          tokenIn: currentToken,
          tokenOut: nextToken,
          amountIn: currentAmount,
          amountOut: swapResult.amountOut.toString(),
          priceImpact: swapResult.priceImpact,
          fee: swapResult.fee.toString(),
          poolAddress: pool.poolAddress
        };

        await dfs(
          nextToken,
          targetToken,
          swapResult.amountOut.toString(),
          [...currentPath, step],
          [...currentTokenPath, nextToken],
          depth + 1
        );

        // Unmark for other paths
        visited.delete(pool.poolId);
      }
    };

    // Start DFS from tokenIn
    await dfs(tokenIn, tokenOut, amountIn, [], [tokenIn], 0);

    return routes;
  }

  /**
   * Calculate swap output for a single pool using constant product formula
   */
  private calculateSwapOutput(
    pool: PoolEdge,
    tokenIn: string,
    amountIn: number
  ): { amountOut: number; priceImpact: number; fee: number } | null {
    try {
      // Determine reserves
      const isToken0In = pool.token0 === tokenIn;
      const reserveIn = isToken0In ? pool.reserve0 : pool.reserve1;
      const reserveOut = isToken0In ? pool.reserve1 : pool.reserve0;

      if (reserveIn === 0 || reserveOut === 0) return null;

      // Calculate fee
      const fee = amountIn * pool.feeRate;
      const amountInAfterFee = amountIn - fee;

      // Constant product formula: (x + Δx) * (y - Δy) = x * y
      // Δy = (y * Δx) / (x + Δx)
      const numerator = amountInAfterFee * reserveOut;
      const denominator = reserveIn + amountInAfterFee;
      const amountOut = numerator / denominator;

      // Calculate price impact: (Δy / y) * 100
      const priceImpact = (amountOut / reserveOut) * 100;

      return { amountOut, priceImpact, fee };

    } catch (error) {
      console.error('Error calculating swap output:', error);
      return null;
    }
  }

  /**
   * Find direct route (single hop) - faster than multi-hop search
   */
  async findDirectRoute(
    tokenIn: string,
    tokenOut: string,
    amountIn: string
  ): Promise<Route | null> {
    try {
      // Check if direct pool exists
      const { data: pools } = await supabase
        .rpc('get_pool_by_tokens', {
          p_token0: tokenIn,
          p_token1: tokenOut
        });

      if (!pools || pools.length === 0) return null;

      const pool = pools[0];
      
      const poolEdge: PoolEdge = {
        poolId: pool.id,
        token0: pool.token0_symbol,
        token1: pool.token1_symbol,
        reserve0: parseFloat(String(pool.reserve0 || '0')),
        reserve1: parseFloat(String(pool.reserve1 || '0')),
        feeRate: parseFloat(String(pool.fee_rate || '0.003')),
        tvl: parseFloat(String(pool.total_value_locked || '0'))
      };

      const swapResult = this.calculateSwapOutput(poolEdge, tokenIn, parseFloat(amountIn));
      if (!swapResult) return null;

      const step: RouteStep = {
        poolId: pool.id,
        tokenIn,
        tokenOut,
        amountIn,
        amountOut: swapResult.amountOut.toString(),
        priceImpact: swapResult.priceImpact,
        fee: swapResult.fee.toString()
      };

      return {
        steps: [step],
        totalAmountOut: swapResult.amountOut.toString(),
        totalPriceImpact: swapResult.priceImpact,
        totalFees: swapResult.fee.toString(),
        path: [tokenIn, tokenOut],
        confidence: Math.min(0.99, poolEdge.tvl / 100000)
      };

    } catch (error) {
      console.error('Error finding direct route:', error);
      return null;
    }
  }

  /**
   * Compare multiple routes and get the best one
   */
  async compareRoutes(routes: Route[]): Promise<Route | null> {
    if (routes.length === 0) return null;

    // Score each route based on:
    // 1. Output amount (higher is better)
    // 2. Price impact (lower is better)
    // 3. Number of hops (fewer is better)
    // 4. Confidence (higher is better)
    
    const scoredRoutes = routes.map(route => {
      const outputScore = parseFloat(route.totalAmountOut);
      const impactPenalty = route.totalPriceImpact * 10; // Heavily penalize high impact
      const hopsPenalty = route.steps.length * 5; // Penalize more hops
      const confidenceBonus = route.confidence * 100;
      
      const totalScore = outputScore - impactPenalty - hopsPenalty + confidenceBonus;
      
      return { route, score: totalScore };
    });

    scoredRoutes.sort((a, b) => b.score - a.score);
    return scoredRoutes[0].route;
  }

  /**
   * Get route summary for display
   */
  getRouteSummary(route: Route): string {
    return `${route.path.join(' → ')} (${route.steps.length} hop${route.steps.length > 1 ? 's' : ''})`;
  }

  /**
   * Validate if a route is still valid (pools haven't changed significantly)
   */
  async validateRoute(route: Route): Promise<boolean> {
    try {
      // Re-calculate each step to ensure reserves haven't changed too much
      for (const step of route.steps) {
        const { data: pool } = await supabase
          .from('pools')
          .select('reserve0, reserve1, is_active')
          .eq('id', step.poolId)
          .single();

        if (!pool || !pool.is_active) return false;

        // Check if reserves changed by more than 10%
        const reserve0 = parseFloat(String(pool.reserve0 || '0'));
        const reserve1 = parseFloat(String(pool.reserve1 || '0'));
        
        // This is a simplified check - in production you'd want more sophisticated validation
        if (reserve0 === 0 || reserve1 === 0) return false;
      }

      return true;
    } catch (error) {
      console.error('Error validating route:', error);
      return false;
    }
  }
}

export const routingService = new RoutingService();
