export interface StopLossOrder {
  id: string;
  asset: string;
  type: 'stop_loss' | 'take_profit' | 'trailing_stop';
  triggerPrice: number;
  amount: number;
  isActive: boolean;
  createdAt: Date;
}

export interface TradingStrategy {
  id: string;
  name: string;
  description: string;
  creator: string;
  performance: {
    totalReturn: number;
    winRate: number;
    sharpeRatio: number;
    maxDrawdown: number;
  };
  followers: number;
  isPublic: boolean;
  riskLevel: 'conservative' | 'moderate' | 'aggressive';
}

export interface BacktestResult {
  strategy: string;
  timeframe: string;
  totalReturn: number;
  annualizedReturn: number;
  volatility: number;
  sharpeRatio: number;
  maxDrawdown: number;
  winRate: number;
  totalTrades: number;
  profitFactor: number;
  trades: {
    date: Date;
    asset: string;
    action: 'buy' | 'sell';
    price: number;
    amount: number;
    pnl: number;
  }[];
}

export interface CopyTradingPosition {
  id: string;
  traderId: string;
  traderName: string;
  asset: string;
  action: 'buy' | 'sell';
  amount: number;
  entryPrice: number;
  currentPrice: number;
  pnl: number;
  status: 'open' | 'closed';
  copiedAt: Date;
}

export class AdvancedTrading {
  private static orders: StopLossOrder[] = [];
  private static strategies: TradingStrategy[] = [
    {
      id: 'strat-1',
      name: 'DeFi Momentum',
      description: 'Follows momentum in DeFi tokens with risk management',
      creator: 'CryptoTrader_Pro',
      performance: {
        totalReturn: 45.8,
        winRate: 67,
        sharpeRatio: 1.8,
        maxDrawdown: -12.5
      },
      followers: 1240,
      isPublic: true,
      riskLevel: 'moderate'
    },
    {
      id: 'strat-2',
      name: 'Bitcoin Scalping',
      description: 'Short-term BTC trades based on technical analysis',
      creator: 'BitcoinMaster',
      performance: {
        totalReturn: 23.4,
        winRate: 72,
        sharpeRatio: 2.1,
        maxDrawdown: -8.2
      },
      followers: 856,
      isPublic: true,
      riskLevel: 'aggressive'
    }
  ];

  static createStopLoss(asset: string, type: StopLossOrder['type'], triggerPrice: number, amount: number): string {
    const order: StopLossOrder = {
      id: `order-${Date.now()}`,
      asset,
      type,
      triggerPrice,
      amount,
      isActive: true,
      createdAt: new Date()
    };
    
    this.orders.push(order);
    return order.id;
  }

  static getActiveOrders(): StopLossOrder[] {
    return this.orders.filter(order => order.isActive);
  }

  static cancelOrder(orderId: string): boolean {
    const order = this.orders.find(o => o.id === orderId);
    if (order) {
      order.isActive = false;
      return true;
    }
    return false;
  }

  static getStrategies(): TradingStrategy[] {
    return this.strategies;
  }

  static backtestStrategy(strategyId: string, timeframe: string): BacktestResult {
    const strategy = this.strategies.find(s => s.id === strategyId);
    if (!strategy) throw new Error('Strategy not found');

    // Simulate backtest results
    const trades = Array.from({ length: 50 }, (_, i) => ({
      date: new Date(Date.now() - (50 - i) * 24 * 60 * 60 * 1000),
      asset: ['BTC', 'ETH', 'SOL'][Math.floor(Math.random() * 3)],
      action: Math.random() > 0.5 ? 'buy' : 'sell' as 'buy' | 'sell',
      price: 100 + Math.random() * 1000,
      amount: Math.random() * 2,
      pnl: (Math.random() - 0.4) * 1000
    }));

    return {
      strategy: strategy.name,
      timeframe,
      totalReturn: strategy.performance.totalReturn,
      annualizedReturn: strategy.performance.totalReturn * (365 / 30),
      volatility: 15 + Math.random() * 20,
      sharpeRatio: strategy.performance.sharpeRatio,
      maxDrawdown: strategy.performance.maxDrawdown,
      winRate: strategy.performance.winRate,
      totalTrades: trades.length,
      profitFactor: 1.1 + Math.random() * 0.9,
      trades
    };
  }

  static simulateTrade(asset: string, action: 'buy' | 'sell', amount: number): {
    estimatedPrice: number;
    fees: number;
    slippage: number;
    totalCost: number;
    impact: number;
  } {
    const basePrice = 100 + Math.random() * 1000;
    const slippage = amount > 1 ? Math.random() * 0.02 : Math.random() * 0.005;
    const fees = amount * basePrice * 0.003; // 0.3% fee
    
    return {
      estimatedPrice: basePrice * (1 + slippage),
      fees,
      slippage: slippage * 100,
      totalCost: amount * basePrice * (1 + slippage) + fees,
      impact: slippage * 100
    };
  }

  static getCopyTradingPositions(): CopyTradingPosition[] {
    return [
      {
        id: 'copy-1',
        traderId: 'trader-1',
        traderName: 'CryptoTrader_Pro',
        asset: 'ETH',
        action: 'buy',
        amount: 2.5,
        entryPrice: 2850,
        currentPrice: 2920,
        pnl: 175,
        status: 'open',
        copiedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        id: 'copy-2',
        traderId: 'trader-2',
        traderName: 'DeFi_Master',
        asset: 'SOL',
        action: 'buy',
        amount: 50,
        entryPrice: 95,
        currentPrice: 102,
        pnl: 350,
        status: 'open',
        copiedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
      }
    ];
  }
}