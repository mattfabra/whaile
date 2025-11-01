import { useState, useEffect } from 'react';
import { SwapQuote } from '@/types/contracts';
import { swapService } from '@/services/dex/swapService';
import { supabase } from '@/integrations/supabase/client';
import { analyticsService } from '@/services/monitoring/analyticsService';
import { performanceMonitor } from '@/services/monitoring/performanceMonitor';
import { toast } from 'sonner';

export const useDEXTransactions = () => {
  const [loading, setLoading] = useState(false);
  const [swapHistory, setSwapHistory] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState({
    totalValueLocked: 0,
    volume24h: 0,
    fees24h: 0,
    totalPools: 0
  });

  const getSwapQuote = async (
    tokenIn: string,
    tokenOut: string,
    amountIn: string
  ): Promise<SwapQuote | null> => {
    try {
      setLoading(true);
      
      return await performanceMonitor.measureAsync(
        'getSwapQuote',
        async () => {
          const quote = await swapService.getSwapQuote(tokenIn, tokenOut, amountIn);
          
          if (quote) {
            analyticsService.trackEvent({
              event_name: 'swap_quote_fetched',
              event_data: {
                token_in: tokenIn,
                token_out: tokenOut,
                amount_in: amountIn,
                price_impact: quote.priceImpact
              }
            });
          }
          
          return quote;
        },
        'swap_quote'
      );
    } catch (error) {
      console.error('Error getting swap quote:', error);
      analyticsService.trackError(
        error instanceof Error ? error.message : 'Unknown error',
        error instanceof Error ? error.stack : undefined,
        'getSwapQuote'
      );
      return null;
    } finally {
      setLoading(false);
    }
  };

  const executeSwap = async (
    tokenIn: string,
    tokenOut: string,
    amountIn: string,
    minimumAmountOut: string
  ) => {
    try {
      setLoading(true);
      
      analyticsService.trackSwapInitiated(tokenIn, tokenOut, parseFloat(amountIn));
      
      const result = await performanceMonitor.measureAsync(
        'executeSwap',
        async () => {
          return await swapService.executeSwap(
            tokenIn,
            tokenOut,
            amountIn,
            minimumAmountOut
          );
        },
        'swap_execution'
      );
      
      if (result.success) {
        await loadSwapHistory();
        await loadAnalytics();
        
        analyticsService.trackSwapCompleted(
          tokenIn,
          tokenOut,
          parseFloat(amountIn),
          parseFloat(minimumAmountOut),
          result.txHash || ''
        );
        
        toast.success('Swap executed successfully!');
      } else {
        analyticsService.trackSwapFailed(
          tokenIn,
          tokenOut,
          parseFloat(amountIn),
          result.error || 'Unknown error'
        );
        
        toast.error(result.error || 'Swap failed');
      }
      
      return result;
    } catch (error) {
      console.error('Error executing swap:', error);
      const errorMessage = error instanceof Error ? error.message : 'Swap execution failed';
      
      analyticsService.trackSwapFailed(tokenIn, tokenOut, parseFloat(amountIn), errorMessage);
      analyticsService.trackError(errorMessage, error instanceof Error ? error.stack : undefined, 'executeSwap');
      
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const loadSwapHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const history = await performanceMonitor.measureAsync(
        'loadSwapHistory',
        () => swapService.getSwapHistory(user.id),
        'data_fetch'
      );
      
      setSwapHistory(history);
    } catch (error) {
      console.error('Error loading swap history:', error);
      analyticsService.trackError(
        error instanceof Error ? error.message : 'Unknown error',
        error instanceof Error ? error.stack : undefined,
        'loadSwapHistory'
      );
    }
  };

  const loadAnalytics = async () => {
    try {
      const analyticsData = await performanceMonitor.measureAsync(
        'loadAnalytics',
        () => swapService.getPoolAnalytics(),
        'data_fetch'
      );
      
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error loading analytics:', error);
      analyticsService.trackError(
        error instanceof Error ? error.message : 'Unknown error',
        error instanceof Error ? error.stack : undefined,
        'loadAnalytics'
      );
    }
  };

  useEffect(() => {
    loadSwapHistory();
    loadAnalytics();
  }, []);

  return {
    loading,
    swapHistory,
    analytics,
    getSwapQuote,
    executeSwap,
    loadSwapHistory,
    loadAnalytics
  };
};