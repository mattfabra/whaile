import { supabase } from '@/integrations/supabase/client';

export interface AdvancedMetrics {
  totalValue: number;
  totalReturn: number;
  totalReturnPercentage: number;
  sharpeRatio: number;
  volatility: number;
  maxDrawdown: number;
  winRate: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  bestDay: { date: string; return: number };
  worstDay: { date: string; return: number };
  totalTrades: number;
  successfulTrades: number;
}

export interface RiskMetrics {
  overallScore: number;
  diversificationScore: number;
  liquidityScore: number;
  concentrationRisk: number;
  volatilityRisk: number;
  recommendations: string[];
}

export interface BenchmarkData {
  name: string;
  symbol: string;
  return: number;
  volatility: number;
  correlation: number;
  alpha: number;
  beta: number;
}

export interface PerformanceData {
  timestamp: number;
  date: string;
  portfolioValue: number;
  dailyReturn: number;
  cumulativeReturn: number;
}

export class AdvancedAnalyticsService {
  /**
   * Calculate comprehensive portfolio metrics from real transaction data
   */
  static async calculateAdvancedMetrics(userId: string): Promise<AdvancedMetrics> {
    try {
      // Fetch user's transactions
      const { data: transactions, error: txError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (txError) throw txError;

      // Fetch user's positions
      const { data: positions, error: posError } = await supabase
        .from('positions')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (posError) throw posError;

      // Calculate total portfolio value
      const totalValue = positions?.reduce((sum, pos) => sum + Number(pos.current_value), 0) || 0;

      // Calculate returns from transactions
      const completedTrades = transactions?.filter(tx => 
        tx.status === 'confirmed'
      ) || [];

      let totalProfit = 0;
      let totalLoss = 0;
      let wins = 0;
      let losses = 0;
      let totalWinAmount = 0;
      let totalLossAmount = 0;

      completedTrades.forEach(trade => {
        const profit = Number(trade.to_amount) - Number(trade.from_amount);
        if (profit > 0) {
          wins++;
          totalProfit += profit;
          totalWinAmount += profit;
        } else if (profit < 0) {
          losses++;
          totalLoss += Math.abs(profit);
          totalLossAmount += Math.abs(profit);
        }
      });

      const winRate = completedTrades.length > 0 ? (wins / completedTrades.length) * 100 : 0;
      const profitFactor = totalLoss > 0 ? totalProfit / totalLoss : totalProfit > 0 ? Infinity : 0;
      const avgWin = wins > 0 ? totalWinAmount / wins : 0;
      const avgLoss = losses > 0 ? totalLossAmount / losses : 0;

      // Calculate total return
      const totalInvested = positions?.reduce((sum, pos) => sum + Number(pos.initial_value), 0) || 1;
      const totalReturn = totalValue - totalInvested;
      const totalReturnPercentage = (totalReturn / totalInvested) * 100;

      // Calculate Sharpe Ratio (simplified)
      const riskFreeRate = 0.02; // 2% annual risk-free rate
      const annualReturn = totalReturnPercentage;
      const sharpeRatio = annualReturn > 0 ? (annualReturn - riskFreeRate) / Math.max(5, annualReturn * 0.15) : 0;

      // Calculate volatility and max drawdown from historical data
      const { volatility, maxDrawdown, bestDay, worstDay } = await this.calculateRiskMetrics(userId);

      return {
        totalValue,
        totalReturn,
        totalReturnPercentage,
        sharpeRatio,
        volatility,
        maxDrawdown,
        winRate,
        profitFactor,
        avgWin,
        avgLoss,
        bestDay,
        worstDay,
        totalTrades: completedTrades.length,
        successfulTrades: wins
      };
    } catch (error) {
      console.error('Error calculating advanced metrics:', error);
      throw error;
    }
  }

  /**
   * Calculate risk metrics and volatility
   */
  static async calculateRiskMetrics(userId: string): Promise<{
    volatility: number;
    maxDrawdown: number;
    bestDay: { date: string; return: number };
    worstDay: { date: string; return: number };
  }> {
    try {
      // Get historical portfolio values (simulated from positions)
      const { data: positions } = await supabase
        .from('positions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (!positions || positions.length === 0) {
        return {
          volatility: 0,
          maxDrawdown: 0,
          bestDay: { date: new Date().toISOString(), return: 0 },
          worstDay: { date: new Date().toISOString(), return: 0 }
        };
      }

      // Calculate daily returns
      const dailyReturns: number[] = [];
      let maxValue = 0;
      let maxDrawdown = 0;
      let bestReturn = 0;
      let worstReturn = 0;
      let bestDate = new Date().toISOString();
      let worstDate = new Date().toISOString();

      for (let i = 1; i < positions.length; i++) {
        const prevValue = Number(positions[i - 1].current_value);
        const currValue = Number(positions[i].current_value);
        const dailyReturn = ((currValue - prevValue) / prevValue) * 100;
        
        dailyReturns.push(dailyReturn);

        if (dailyReturn > bestReturn) {
          bestReturn = dailyReturn;
          bestDate = positions[i].created_at;
        }
        if (dailyReturn < worstReturn) {
          worstReturn = dailyReturn;
          worstDate = positions[i].created_at;
        }

        // Calculate drawdown
        maxValue = Math.max(maxValue, currValue);
        const drawdown = ((maxValue - currValue) / maxValue) * 100;
        maxDrawdown = Math.max(maxDrawdown, drawdown);
      }

      // Calculate volatility (standard deviation of returns)
      const mean = dailyReturns.reduce((sum, val) => sum + val, 0) / dailyReturns.length;
      const variance = dailyReturns.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / dailyReturns.length;
      const volatility = Math.sqrt(variance);

      return {
        volatility,
        maxDrawdown,
        bestDay: { date: bestDate, return: bestReturn },
        worstDay: { date: worstDate, return: worstReturn }
      };
    } catch (error) {
      console.error('Error calculating risk metrics:', error);
      return {
        volatility: 0,
        maxDrawdown: 0,
        bestDay: { date: new Date().toISOString(), return: 0 },
        worstDay: { date: new Date().toISOString(), return: 0 }
      };
    }
  }

  /**
   * Calculate detailed risk assessment
   */
  static async assessPortfolioRisk(userId: string): Promise<RiskMetrics> {
    try {
      const { data: positions } = await supabase
        .from('positions')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (!positions || positions.length === 0) {
        return {
          overallScore: 0,
          diversificationScore: 0,
          liquidityScore: 0,
          concentrationRisk: 0,
          volatilityRisk: 0,
          recommendations: ['Start building your portfolio to get risk analysis']
        };
      }

      const totalValue = positions.reduce((sum, pos) => sum + Number(pos.current_value), 0);

      // Calculate diversification score
      const uniqueAssets = new Set(positions.map(p => p.asset_symbol)).size;
      const diversificationScore = Math.min(100, (uniqueAssets / 10) * 100);

      // Calculate concentration risk
      const largestPosition = Math.max(...positions.map(p => Number(p.current_value)));
      const concentrationRisk = (largestPosition / totalValue) * 100;

      // Calculate liquidity score based on position types
      const liquidPositions = positions.filter(p => 
        p.position_type === 'staking' || p.position_type === 'liquidity'
      ).length;
      const liquidityScore = (liquidPositions / positions.length) * 100;

      // Get volatility risk
      const { volatility } = await this.calculateRiskMetrics(userId);
      const volatilityRisk = Math.min(100, volatility * 10);

      // Calculate overall score
      const overallScore = (
        diversificationScore * 0.3 +
        liquidityScore * 0.3 +
        (100 - concentrationRisk) * 0.2 +
        (100 - volatilityRisk) * 0.2
      );

      // Generate recommendations
      const recommendations: string[] = [];
      if (diversificationScore < 50) {
        recommendations.push('Diversifique seu portfólio com mais ativos diferentes');
      }
      if (concentrationRisk > 40) {
        recommendations.push('Reduza a concentração em ativos individuais');
      }
      if (liquidityScore < 60) {
        recommendations.push('Aumente a liquidez mantendo mais posições líquidas');
      }
      if (volatilityRisk > 30) {
        recommendations.push('Considere adicionar ativos menos voláteis');
      }
      if (recommendations.length === 0) {
        recommendations.push('Seu portfólio está bem balanceado!');
      }

      return {
        overallScore,
        diversificationScore,
        liquidityScore,
        concentrationRisk,
        volatilityRisk,
        recommendations
      };
    } catch (error) {
      console.error('Error assessing portfolio risk:', error);
      throw error;
    }
  }

  /**
   * Get benchmark comparisons
   */
  static async getBenchmarkComparison(portfolioReturn: number, portfolioVolatility: number): Promise<BenchmarkData[]> {
    // Mock benchmark data - in production, fetch from real APIs
    return [
      {
        name: 'Bitcoin',
        symbol: 'BTC',
        return: 45.2,
        volatility: 28.5,
        correlation: 0.75,
        alpha: portfolioReturn - 45.2,
        beta: portfolioVolatility / 28.5
      },
      {
        name: 'Ethereum',
        symbol: 'ETH',
        return: 38.7,
        volatility: 32.1,
        correlation: 0.82,
        alpha: portfolioReturn - 38.7,
        beta: portfolioVolatility / 32.1
      },
      {
        name: 'S&P 500',
        symbol: 'SPX',
        return: 12.5,
        volatility: 15.2,
        correlation: 0.45,
        alpha: portfolioReturn - 12.5,
        beta: portfolioVolatility / 15.2
      },
      {
        name: 'DeFi Index',
        symbol: 'DEFI',
        return: 52.3,
        volatility: 42.8,
        correlation: 0.88,
        alpha: portfolioReturn - 52.3,
        beta: portfolioVolatility / 42.8
      }
    ];
  }

  /**
   * Get historical performance data
   */
  static async getPerformanceHistory(userId: string, days: number = 30): Promise<PerformanceData[]> {
    try {
      const { data: positions } = await supabase
        .from('positions')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: true });

      if (!positions || positions.length === 0) {
        return [];
      }

      const initialValue = Number(positions[0].initial_value);
      const performanceData: PerformanceData[] = [];

      positions.forEach((pos, index) => {
        const currentValue = Number(pos.current_value);
        const dailyReturn = index > 0 
          ? ((currentValue - Number(positions[index - 1].current_value)) / Number(positions[index - 1].current_value)) * 100
          : 0;
        const cumulativeReturn = ((currentValue - initialValue) / initialValue) * 100;

        performanceData.push({
          timestamp: new Date(pos.created_at).getTime(),
          date: new Date(pos.created_at).toLocaleDateString('pt-BR'),
          portfolioValue: currentValue,
          dailyReturn,
          cumulativeReturn
        });
      });

      return performanceData;
    } catch (error) {
      console.error('Error fetching performance history:', error);
      return [];
    }
  }
}
