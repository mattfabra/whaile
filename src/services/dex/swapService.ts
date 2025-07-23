import { supabase } from '@/integrations/supabase/client';
import { SwapQuote } from '@/types/contracts';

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

      return {
        amountIn,
        amountOut: swapResult.amount_out.toString(),
        priceImpact: swapResult.price_impact,
        slippage,
        fee: swapResult.fee.toString(),
        route: [tokenIn, tokenOut],
        minimumReceived: minimumReceived.toString()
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
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      // Get swap quote
      const quote = await this.getSwapQuote(tokenIn, tokenOut, amountIn);
      if (!quote) {
        return { success: false, error: 'Unable to get swap quote' };
      }

      // Check slippage
      if (parseFloat(quote.amountOut) < parseFloat(minimumAmountOut)) {
        return { success: false, error: 'Slippage tolerance exceeded' };
      }

      // Find and update pool reserves
      const { data: pools } = await supabase
        .rpc('get_pool_by_tokens', { 
          p_token0: tokenIn, 
          p_token1: tokenOut 
        });

      if (!pools || pools.length === 0) {
        return { success: false, error: 'Pool not found' };
      }

      const pool = pools[0];

      // Determine which token is being swapped
      let newReserve0: number, newReserve1: number;
      
      if (pool.token0_symbol === tokenIn) {
        newReserve0 = pool.reserve0 + parseFloat(amountIn);
        newReserve1 = pool.reserve1 - parseFloat(quote.amountOut);
      } else {
        newReserve0 = pool.reserve0 - parseFloat(quote.amountOut);
        newReserve1 = pool.reserve1 + parseFloat(amountIn);
      }

      // Update pool reserves
      const { error: updateError } = await supabase
        .from('pools')
        .update({
          reserve0: newReserve0,
          reserve1: newReserve1,
          volume_24h: pool.volume_24h + parseFloat(amountIn),
          updated_at: new Date().toISOString()
        })
        .eq('id', pool.id);

      if (updateError) throw updateError;

      // Record transaction
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          transaction_type: 'swap',
          from_asset: tokenIn,
          to_asset: tokenOut,
          from_amount: parseFloat(amountIn),
          to_amount: parseFloat(quote.amountOut),
          price: parseFloat(quote.amountOut) / parseFloat(amountIn),
          gas_fee: parseFloat(quote.fee),
          slippage: quote.slippage,
          status: 'confirmed',
          metadata: {
            pool_id: pool.id,
            price_impact: quote.priceImpact
          }
        });

      if (transactionError) throw transactionError;

      // Mock transaction hash
      const txHash = '0x' + Math.random().toString(16).substr(2, 64);

      return { success: true, txHash };
    } catch (error) {
      console.error('Error executing swap:', error);
      return { success: false, error: 'Swap execution failed' };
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