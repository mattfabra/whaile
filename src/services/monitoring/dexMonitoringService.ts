import { analyticsService } from './analyticsService';
import { performanceMonitor } from './performanceMonitor';

interface GasPriceData {
  fast: number;
  standard: number;
  slow: number;
  timestamp: number;
}

interface DEXMetrics {
  swapCount: number;
  totalVolume: number;
  uniqueUsers: number;
  averageSlippage: number;
  failedTransactions: number;
  averageGasUsed: number;
}

class DEXMonitoringService {
  private metrics: DEXMetrics = {
    swapCount: 0,
    totalVolume: 0,
    uniqueUsers: 0,
    averageSlippage: 0,
    failedTransactions: 0,
    averageGasUsed: 0
  };

  private gasPrices: GasPriceData | null = null;
  private userSet: Set<string> = new Set();

  // Track swap attempt
  trackSwapAttempt(userId: string, tokenIn: string, tokenOut: string, amountIn: number) {
    this.userSet.add(userId);
    this.metrics.uniqueUsers = this.userSet.size;

    analyticsService.trackSwapInitiated(tokenIn, tokenOut, amountIn);
    performanceMonitor.startMeasure(`swap_${Date.now()}`);
  }

  // Track successful swap
  trackSwapSuccess(
    userId: string,
    tokenIn: string,
    tokenOut: string,
    amountIn: number,
    amountOut: number,
    txHash: string,
    gasUsed: number,
    slippage: number
  ) {
    this.metrics.swapCount++;
    this.metrics.totalVolume += amountIn;
    this.metrics.averageGasUsed = 
      (this.metrics.averageGasUsed * (this.metrics.swapCount - 1) + gasUsed) / this.metrics.swapCount;
    this.metrics.averageSlippage = 
      (this.metrics.averageSlippage * (this.metrics.swapCount - 1) + slippage) / this.metrics.swapCount;

    analyticsService.trackSwapCompleted(tokenIn, tokenOut, amountIn, amountOut, txHash);
    performanceMonitor.endMeasure(`swap_${Date.now()}`, 'swap_success');

    console.log('[DEX Monitor] Swap successful:', {
      txHash,
      gasUsed,
      slippage: `${slippage.toFixed(2)}%`,
      volume: amountIn
    });
  }

  // Track failed swap
  trackSwapFailure(
    userId: string,
    tokenIn: string,
    tokenOut: string,
    amountIn: number,
    error: string
  ) {
    this.metrics.failedTransactions++;

    analyticsService.trackSwapFailed(tokenIn, tokenOut, amountIn, error);
    performanceMonitor.endMeasure(`swap_${Date.now()}`, 'swap_failed');

    console.warn('[DEX Monitor] Swap failed:', {
      error,
      tokenIn,
      tokenOut,
      amountIn
    });
  }

  // Track liquidity operations
  trackLiquidityAdded(poolId: string, amount0: number, amount1: number, gasUsed: number) {
    this.metrics.averageGasUsed = 
      (this.metrics.averageGasUsed * this.metrics.swapCount + gasUsed) / (this.metrics.swapCount + 1);

    analyticsService.trackLiquidityAdded(poolId, 'token0', 'token1', amount0, amount1);
    
    console.log('[DEX Monitor] Liquidity added:', {
      poolId,
      amount0,
      amount1,
      gasUsed
    });
  }

  trackLiquidityRemoved(poolId: string, lpAmount: number, gasUsed: number) {
    analyticsService.trackLiquidityRemoved(poolId, lpAmount);
    
    console.log('[DEX Monitor] Liquidity removed:', {
      poolId,
      lpAmount,
      gasUsed
    });
  }

  // Monitor gas prices
  async updateGasPrices(): Promise<GasPriceData> {
    try {
      // In production, fetch from gas price oracle
      // For now, simulate gas prices
      this.gasPrices = {
        fast: Math.floor(30 + Math.random() * 20), // 30-50 Gwei
        standard: Math.floor(20 + Math.random() * 10), // 20-30 Gwei
        slow: Math.floor(10 + Math.random() * 10), // 10-20 Gwei
        timestamp: Date.now()
      };

      return this.gasPrices;
    } catch (error) {
      console.error('[DEX Monitor] Failed to update gas prices:', error);
      throw error;
    }
  }

  getGasPrices(): GasPriceData | null {
    return this.gasPrices;
  }

  // Get current metrics
  getMetrics(): DEXMetrics {
    return { ...this.metrics };
  }

  // Reset metrics
  resetMetrics() {
    this.metrics = {
      swapCount: 0,
      totalVolume: 0,
      uniqueUsers: 0,
      averageSlippage: 0,
      failedTransactions: 0,
      averageGasUsed: 0
    };
    this.userSet.clear();
  }

  // Calculate success rate
  getSuccessRate(): number {
    const total = this.metrics.swapCount + this.metrics.failedTransactions;
    return total > 0 ? (this.metrics.swapCount / total) * 100 : 0;
  }

  // Get performance summary
  getSummary() {
    return {
      ...this.metrics,
      successRate: this.getSuccessRate(),
      gasPrices: this.gasPrices,
      lastUpdate: new Date().toISOString()
    };
  }
}

export const dexMonitoringService = new DEXMonitoringService();

// Auto-update gas prices every 30 seconds
if (typeof window !== 'undefined') {
  setInterval(() => {
    dexMonitoringService.updateGasPrices().catch(console.error);
  }, 30000);
  
  // Initial fetch
  dexMonitoringService.updateGasPrices().catch(console.error);
}
