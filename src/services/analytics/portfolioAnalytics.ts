export interface PortfolioMetrics {
  totalValue: number;
  dailyChange: number;
  weeklyChange: number;
  monthlyChange: number;
  yearlyChange: number;
  sharpeRatio: number;
  volatility: number;
  maxDrawdown: number;
  winRate: number;
  profitFactor: number;
}

export interface RiskMetrics {
  riskScore: number;
  diversificationScore: number;
  liquidityScore: number;
  concentrationRisk: number;
  correlationRisk: number;
}

export interface BenchmarkComparison {
  benchmarkName: string;
  portfolioReturn: number;
  benchmarkReturn: number;
  alpha: number;
  beta: number;
  outperformance: number;
}

export interface MarketAlert {
  id: string;
  type: 'opportunity' | 'risk' | 'news' | 'technical';
  asset: string;
  title: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  timestamp: Date;
  actionable: boolean;
}

export class PortfolioAnalytics {
  static calculateMetrics(assets: any[], transactions: any[]): PortfolioMetrics {
    // Simulate advanced portfolio metrics calculation
    const totalValue = assets.reduce((sum, asset) => sum + (asset.balance * asset.currentPrice), 0);
    
    return {
      totalValue,
      dailyChange: Math.random() * 10 - 5,
      weeklyChange: Math.random() * 20 - 10,
      monthlyChange: Math.random() * 30 - 15,
      yearlyChange: Math.random() * 100 - 50,
      sharpeRatio: 1.2 + Math.random() * 0.8,
      volatility: 15 + Math.random() * 20,
      maxDrawdown: -(5 + Math.random() * 15),
      winRate: 55 + Math.random() * 25,
      profitFactor: 1.1 + Math.random() * 0.9
    };
  }

  static assessRisk(assets: any[]): RiskMetrics {
    const assetCount = assets.length;
    const diversificationScore = Math.min(assetCount * 10, 100);
    
    return {
      riskScore: 30 + Math.random() * 40,
      diversificationScore,
      liquidityScore: 70 + Math.random() * 25,
      concentrationRisk: Math.random() * 50,
      correlationRisk: Math.random() * 30
    };
  }

  static getBenchmarkComparison(portfolioReturn: number): BenchmarkComparison[] {
    return [
      {
        benchmarkName: 'S&P 500',
        portfolioReturn,
        benchmarkReturn: 8.5,
        alpha: portfolioReturn - 8.5,
        beta: 0.8 + Math.random() * 0.4,
        outperformance: portfolioReturn - 8.5
      },
      {
        benchmarkName: 'Bitcoin',
        portfolioReturn,
        benchmarkReturn: 12.3,
        alpha: portfolioReturn - 12.3,
        beta: 1.2 + Math.random() * 0.3,
        outperformance: portfolioReturn - 12.3
      },
      {
        benchmarkName: 'DeFi Index',
        portfolioReturn,
        benchmarkReturn: 15.7,
        alpha: portfolioReturn - 15.7,
        beta: 1.5 + Math.random() * 0.5,
        outperformance: portfolioReturn - 15.7
      }
    ];
  }

  static generateAlerts(assets: any[]): MarketAlert[] {
    const alerts: MarketAlert[] = [];
    
    // Generate sample alerts
    if (Math.random() > 0.7) {
      alerts.push({
        id: 'alert-1',
        type: 'opportunity',
        asset: 'ETH',
        title: 'DIP Opportunity Detected',
        message: 'ETH is down 5% from recent high - potential buying opportunity',
        severity: 'medium',
        timestamp: new Date(),
        actionable: true
      });
    }

    if (Math.random() > 0.8) {
      alerts.push({
        id: 'alert-2',
        type: 'risk',
        asset: 'BTC',
        title: 'High Volatility Warning',
        message: 'Bitcoin volatility increased 40% in last 24h',
        severity: 'high',
        timestamp: new Date(),
        actionable: false
      });
    }

    return alerts;
  }
}