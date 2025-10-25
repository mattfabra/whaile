import { supabase } from '@/integrations/supabase/client';
import { SwapQuote } from '@/types/contracts';
import { unifiedPriceOracle } from './unifiedPriceOracle';

export class SwapService {
  async getSwapQuote(
    tokenIn: string,
    tokenOut: string,
    amountIn: string
  ): Promise<SwapQuote | null> {
    try {
      // Find pool for token pair
      const { data: pools, error: poolError } = await supabase
        .rpc('get_pool_by_tokens', { 
          p_token0: tokenIn, 
          p_token1: tokenOut 
        });

      if (poolError || !pools || pools.length === 0) {
        console.error('No pool found for token pair');
        return null;
      }

      const pool = pools[0];

      // Calculate swap output
      const { data: swapData, error: swapError } = await supabase
        .rpc('calculate_swap_output', {
          p_pool_id: pool.id,
          p_amount_in: parseFloat(amountIn),
          p_token_in: tokenIn
        });

      if (swapError || !swapData || swapData.length === 0) {
        console.error('Failed to calculate swap output');
        return null;
      }

      const swapResult = swapData[0];

      const slippage = 0.5; // 0.5% default slippage
      const minimumReceived = swapResult.amount_out * (1 - slippage / 100);

      // Get price source info
      const tokenInPrice = await unifiedPriceOracle.getTokenPrice(tokenIn, 1);

      return {
        amountIn,
        amountOut: swapResult.amount_out.toString(),
        priceImpact: swapResult.price_impact,
        slippage,
        fee: swapResult.fee.toString(),
        route: [tokenIn, tokenOut],
        minimumReceived: minimumReceived.toString(),
        priceSource: tokenInPrice.source,
        priceConfidence: tokenInPrice.confidence
      };
    } catch (error) {
      console.error('Error getting swap quote:', error);
      return null;
    }
  }

  async executeSwap(
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    minimumAmountOut: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      // Use the new real swap edge function
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.access_token) {
        return { success: false, error: 'No valid session' };
      }

      const response = await supabase.functions.invoke('dex-real-swap', {
        body: {
          tokenIn,
          tokenOut,
          amountIn,
          minimumAmountOut,
          walletAddress: user.id, // Using user ID as wallet address for now
          slippage: 0.5
        },
        headers: {
          Authorization: `Bearer ${session.session.access_token}`,
        }
      });

      if (response.error) {
        console.error('Swap function error:', response.error);
        return { 
          success: false, 
          error: response.error.message || 'Swap execution failed' 
        };
      }

      const result = response.data;
      return { 
        success: result.success,
        txHash: result.txHash,
        error: result.error
      };

    } catch (error) {
      console.error('Swap execution error:', error);
      return { 
        success: false, 
        error: 'Network error: ' + error.message 
      };
    }
  }

  async getSwapHistory(userId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .eq('transaction_type', 'swap')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error fetching swap history:', error);
      return [];
    }
  }

  async getPoolAnalytics(): Promise<{
    totalValueLocked: number;
    volume24h: number;
    fees24h: number;
    totalPools: number;
  }> {
    try {
      const { data, error } = await supabase
        .from('pools')
        .select('total_value_locked, volume_24h, fees_24h')
        .eq('pool_type', 'swap')
        .eq('is_active', true);

      if (error) throw error;

      const stats = data.reduce(
        (acc, pool) => ({
          totalValueLocked: acc.totalValueLocked + (pool.total_value_locked || 0),
          volume24h: acc.volume24h + (pool.volume_24h || 0),
          fees24h: acc.fees24h + (pool.fees_24h || 0),
          totalPools: acc.totalPools + 1
        }),
        { totalValueLocked: 0, volume24h: 0, fees24h: 0, totalPools: 0 }
      );

      return stats;
    } catch (error) {
      console.error('Error fetching pool analytics:', error);
      return { totalValueLocked: 0, volume24h: 0, fees24h: 0, totalPools: 0 };
    }
  }
}

export const swapService = new SwapService();