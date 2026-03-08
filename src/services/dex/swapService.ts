/**
 * SwapService - Delegação para Jupiter V6 API
 * 
 * Toda lógica de cotação e execução de swap agora passa pela Jupiter API V6.
 * Métodos de analytics/histórico mantidos para compatibilidade com outros componentes.
 */

import { supabase } from '@/integrations/supabase/client';
import { SwapQuote } from '@/types/contracts';
import { jupiterService } from '@/services/solana/jupiterService';

export class SwapService {
  /**
   * Get swap quote via Jupiter V6
   */
  async getSwapQuote(
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    _enableMultiHop: boolean = true
  ): Promise<SwapQuote | null> {
    try {
      console.log(`💱 [SwapService] Getting Jupiter quote: ${tokenIn} → ${tokenOut}`);

      const quote = await jupiterService.getQuote(tokenIn, tokenOut, parseFloat(amountIn));

      if (!quote) {
        console.log('⚠️ [SwapService] No Jupiter quote available');
        return null;
      }

      return {
        amountIn,
        amountOut: quote.outputAmount.toString(),
        priceImpact: quote.priceImpact,
        slippage: 0.5,
        fee: quote.fee,
        route: quote.route,
        minimumReceived: quote.minimumReceived.toString(),
        priceSource: 'jupiter_v6',
        priceConfidence: 1,
        routeSteps: quote.rawQuote.routePlan.map(s => ({
          label: s.swapInfo.label,
          percent: s.percent,
        })),
        routeConfidence: 1
      };
    } catch (error) {
      console.error('Error getting swap quote:', error);
      return null;
    }
  }

  /**
   * Execute swap via Jupiter V6 (requires signer context from hook)
   * For direct execution, use useJupiterSwap hook instead.
   */
  async executeSwap(
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    minimumAmountOut: string,
    _signer?: any,
    _chainId?: number
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    // Swap execution is handled by useJupiterSwap hook which has wallet context.
    // This method exists for backward compatibility.
    console.warn('[SwapService] executeSwap called directly - use useJupiterSwap hook for wallet-signed swaps');
    return { success: false, error: 'Use useJupiterSwap hook for swap execution' };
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
