import { useState, useCallback } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';

export interface MEVProtectionConfig {
  enabled: boolean;
  maxSlippage: number;
  usePrivateRPC: boolean;
  splitLargeTrades: boolean;
  minTradeSize: number; // Minimum size to split (in USD)
}

export interface MEVRiskAnalysis {
  risk: 'low' | 'medium' | 'high';
  recommendations: string[];
  estimatedSavings?: number;
}

export const useMEVProtection = () => {
  const [config, setConfig] = useLocalStorage<MEVProtectionConfig>('mev-protection-config', {
    enabled: true,
    maxSlippage: 0.5, // 0.5% default for MEV protection
    usePrivateRPC: false,
    splitLargeTrades: true,
    minTradeSize: 10000
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const analyzeMEVRisk = useCallback(async (
    tokenIn: string,
    tokenOut: string,
    amountIn: number
  ): Promise<MEVRiskAnalysis> => {
    setIsAnalyzing(true);

    try {
      const recommendations: string[] = [];
      let risk: 'low' | 'medium' | 'high' = 'low';
      let estimatedSavings = 0;

      // Analysis 1: Trade size
      if (amountIn > 50000) {
        risk = 'high';
        recommendations.push('Large trade detected - high MEV risk');
        recommendations.push('Consider splitting into multiple smaller trades');
        estimatedSavings = amountIn * 0.003; // Est. 0.3% savings
      } else if (amountIn > 10000) {
        risk = 'medium';
        recommendations.push('Medium trade size - moderate MEV risk');
        if (config.splitLargeTrades) {
          recommendations.push('Trade will be automatically split');
        }
        estimatedSavings = amountIn * 0.001; // Est. 0.1% savings
      }

      // Analysis 2: Token pair liquidity
      // In production, check actual liquidity from DEX
      const isLowLiquidity = Math.random() > 0.7; // Mock
      if (isLowLiquidity) {
        risk = risk === 'high' ? 'high' : 'medium';
        recommendations.push('Low liquidity pair - higher MEV risk');
      }

      // Analysis 3: Network congestion
      // In production, check actual gas prices
      const isHighCongestion = Math.random() > 0.6; // Mock
      if (isHighCongestion) {
        recommendations.push('High network congestion - consider waiting');
      }

      // MEV Protection recommendations
      if (config.enabled) {
        recommendations.push(`✓ MEV protection enabled (max ${config.maxSlippage}% slippage)`);
        if (config.usePrivateRPC) {
          recommendations.push('✓ Using private RPC to prevent frontrunning');
        }
      } else {
        recommendations.push('⚠️ MEV protection disabled - enable for better prices');
      }

      return {
        risk,
        recommendations,
        estimatedSavings: estimatedSavings > 0 ? estimatedSavings : undefined
      };
    } finally {
      setIsAnalyzing(false);
    }
  }, [config]);

  const updateConfig = useCallback((updates: Partial<MEVProtectionConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }));
  }, [setConfig]);

  const calculateOptimalTradeSize = useCallback((totalAmount: number): number[] => {
    if (!config.splitLargeTrades || totalAmount < config.minTradeSize) {
      return [totalAmount];
    }

    // Split into chunks of ~$5000 each
    const chunkSize = 5000;
    const numChunks = Math.ceil(totalAmount / chunkSize);
    const chunks: number[] = [];
    
    for (let i = 0; i < numChunks; i++) {
      const remaining = totalAmount - chunks.reduce((a, b) => a + b, 0);
      chunks.push(Math.min(chunkSize, remaining));
    }

    return chunks;
  }, [config]);

  const estimateGasSavings = useCallback((amountIn: number, risk: 'low' | 'medium' | 'high'): number => {
    if (!config.enabled) return 0;

    const savingsPercentage = {
      low: 0.001,    // 0.1%
      medium: 0.002, // 0.2%
      high: 0.005    // 0.5%
    };

    return amountIn * savingsPercentage[risk];
  }, [config.enabled]);

  return {
    config,
    updateConfig,
    analyzeMEVRisk,
    calculateOptimalTradeSize,
    estimateGasSavings,
    isAnalyzing
  };
};
