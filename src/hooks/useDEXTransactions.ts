import { useState, useEffect } from 'react';
import { SwapQuote } from '@/types/contracts';
import { swapService } from '@/services/dex/swapService';
import { supabase } from '@/integrations/supabase/client';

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
      return await swapService.getSwapQuote(tokenIn, tokenOut, amountIn);
    } catch (error) {
      console.error('Error getting swap quote:', error);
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
      const result = await swapService.executeSwap(
        tokenIn,
        tokenOut,
        amountIn,
        minimumAmountOut
      );
      
      if (result.success) {
        await loadSwapHistory(); // Refresh history after successful swap
        await loadAnalytics(); // Refresh analytics
      }
      
      return result;
    } catch (error) {
      console.error('Error executing swap:', error);
      return { success: false, error: 'Swap execution failed' };
    } finally {
      setLoading(false);
    }
  };

  const loadSwapHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const history = await swapService.getSwapHistory(user.id);
      setSwapHistory(history);
    } catch (error) {
      console.error('Error loading swap history:', error);
    }
  };

  const loadAnalytics = async () => {
    try {
      const analyticsData = await swapService.getPoolAnalytics();
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error loading analytics:', error);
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