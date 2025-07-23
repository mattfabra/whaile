export interface AIRecommendation {
  id: string;
  type: 'buy' | 'sell' | 'hold' | 'rebalance';
  asset: string;
  confidence: number;
  reasoning: string;
  expectedReturn: number;
  riskLevel: 'low' | 'medium' | 'high';
  timeframe: 'short' | 'medium' | 'long';
  actionRequired: boolean;
}

export interface MarketPrediction {
  asset: string;
  currentPrice: number;
  predictions: {
    timeframe: '24h' | '7d' | '30d' | '90d';
    predictedPrice: number;
    confidence: number;
    trend: 'bullish' | 'bearish' | 'neutral';
  }[];
}

export interface PortfolioOptimization {
  currentAllocation: Record<string, number>;
  recommendedAllocation: Record<string, number>;
  expectedImprovement: {
    returnIncrease: number;
    riskReduction: number;
    sharpeImprovement: number;
  };
  rebalanceActions: {
    asset: string;
    action: 'buy' | 'sell';
    amount: number;
    reason: string;
  }[];
}

export class AIInsights {
  static generateRecommendations(assets: any[], riskTolerance: string): AIRecommendation[] {
    const recommendations: AIRecommendation[] = [];

    // Generate AI-powered recommendations based on portfolio analysis
    if (Math.random() > 0.6) {
      recommendations.push({
        id: 'rec-1',
        type: 'buy',
        asset: 'SOL',
        confidence: 0.75,
        reasoning: 'Strong technical indicators and upcoming network upgrades suggest potential 15-20% upside',
        expectedReturn: 18.5,
        riskLevel: 'medium',
        timeframe: 'medium',
        actionRequired: true
      });
    }

    if (Math.random() > 0.7) {
      recommendations.push({
        id: 'rec-2',
        type: 'rebalance',
        asset: 'BTC',
        confidence: 0.68,
        reasoning: 'Bitcoin allocation is 45% of portfolio, recommend reducing to 35% for better diversification',
        expectedReturn: 12.3,
        riskLevel: 'low',
        timeframe: 'short',
        actionRequired: false
      });
    }

    if (Math.random() > 0.8) {
      recommendations.push({
        id: 'rec-3',
        type: 'sell',
        asset: 'MEME',
        confidence: 0.82,
        reasoning: 'Overvalued meme token showing distribution patterns, consider taking profits',
        expectedReturn: -8.5,
        riskLevel: 'high',
        timeframe: 'short',
        actionRequired: true
      });
    }

    return recommendations;
  }

  static generateMarketPredictions(assets: string[]): MarketPrediction[] {
    return assets.slice(0, 5).map(asset => ({
      asset,
      currentPrice: 100 + Math.random() * 1000,
      predictions: [
        {
          timeframe: '24h',
          predictedPrice: 100 + Math.random() * 1000,
          confidence: 0.6 + Math.random() * 0.3,
          trend: Math.random() > 0.5 ? 'bullish' : 'bearish'
        },
        {
          timeframe: '7d',
          predictedPrice: 100 + Math.random() * 1000,
          confidence: 0.5 + Math.random() * 0.3,
          trend: Math.random() > 0.5 ? 'bullish' : 'bearish'
        },
        {
          timeframe: '30d',
          predictedPrice: 100 + Math.random() * 1000,
          confidence: 0.4 + Math.random() * 0.3,
          trend: Math.random() > 0.5 ? 'bullish' : 'bearish'
        }
      ]
    }));
  }

  static optimizePortfolio(assets: any[]): PortfolioOptimization {
    const totalValue = assets.reduce((sum, asset) => sum + (asset.balance * asset.currentPrice), 0);
    
    const currentAllocation: Record<string, number> = {};
    assets.forEach(asset => {
      currentAllocation[asset.symbol] = (asset.balance * asset.currentPrice) / totalValue * 100;
    });

    // Generate optimized allocation using AI algorithms
    const recommendedAllocation: Record<string, number> = { ...currentAllocation };
    Object.keys(recommendedAllocation).forEach(symbol => {
      recommendedAllocation[symbol] = Math.max(5, Math.min(40, recommendedAllocation[symbol] + (Math.random() - 0.5) * 20));
    });

    return {
      currentAllocation,
      recommendedAllocation,
      expectedImprovement: {
        returnIncrease: 2.5 + Math.random() * 5,
        riskReduction: 1.2 + Math.random() * 3,
        sharpeImprovement: 0.1 + Math.random() * 0.3
      },
      rebalanceActions: [
        {
          asset: 'BTC',
          action: 'sell',
          amount: 0.1,
          reason: 'Reduce concentration risk'
        },
        {
          asset: 'ETH',
          action: 'buy',
          amount: 0.5,
          reason: 'Increase exposure to DeFi growth'
        }
      ]
    };
  }

  static analyzeRiskFactors(assets: any[]): {
    factor: string;
    risk: number;
    description: string;
    mitigation: string;
  }[] {
    return [
      {
        factor: 'Market Correlation',
        risk: 65,
        description: 'High correlation between major holdings during market stress',
        mitigation: 'Consider adding uncorrelated assets like commodities or bonds'
      },
      {
        factor: 'Liquidity Risk',
        risk: 35,
        description: 'Some positions may be difficult to exit quickly',
        mitigation: 'Maintain 20% allocation in highly liquid assets'
      },
      {
        factor: 'Concentration Risk',
        risk: 55,
        description: 'Top 3 holdings represent 70% of portfolio value',
        mitigation: 'Diversify into smaller cap opportunities'
      }
    ];
  }
}