/**
 * Options Trading Service
 * Provides call and put options trading
 */

export type OptionType = 'call' | 'put';
export type OptionStatus = 'active' | 'exercised' | 'expired';

export interface Option {
  id: string;
  type: OptionType;
  asset: string;
  strikePrice: number;
  premium: number;
  expiryDate: Date;
  status: OptionStatus;
  amount: number;
}

export interface OptionQuote {
  premium: number;
  breakeven: number;
  maxProfit: number;
  maxLoss: number;
  impliedVolatility: number;
}

class OptionsService {
  /**
   * Get option quote
   */
  getOptionQuote(
    type: OptionType,
    asset: string,
    strikePrice: number,
    currentPrice: number,
    expiryDays: number
  ): OptionQuote {
    // Simplified Black-Scholes pricing
    const timeToExpiry = expiryDays / 365;
    const volatility = 0.6; // 60% implied volatility
    const riskFreeRate = 0.05;
    
    const moneyness = currentPrice / strikePrice;
    const premium = this.calculatePremium(
      type,
      currentPrice,
      strikePrice,
      timeToExpiry,
      volatility,
      riskFreeRate
    );
    
    const breakeven = type === 'call' 
      ? strikePrice + premium
      : strikePrice - premium;
    
    const maxProfit = type === 'call' ? Infinity : strikePrice - premium;
    const maxLoss = premium;
    
    return {
      premium,
      breakeven,
      maxProfit,
      maxLoss,
      impliedVolatility: volatility
    };
  }

  /**
   * Calculate option premium
   */
  private calculatePremium(
    type: OptionType,
    spot: number,
    strike: number,
    time: number,
    volatility: number,
    rate: number
  ): number {
    // Simplified premium calculation
    const intrinsic = type === 'call'
      ? Math.max(0, spot - strike)
      : Math.max(0, strike - spot);
    
    const timeValue = spot * volatility * Math.sqrt(time) * 0.4;
    
    return intrinsic + timeValue;
  }

  /**
   * Buy option
   */
  async buyOption(
    type: OptionType,
    asset: string,
    strikePrice: number,
    amount: number,
    expiryDays: number
  ): Promise<Option> {
    const id = `opt-${Date.now()}`;
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + expiryDays);
    
    return {
      id,
      type,
      asset,
      strikePrice,
      premium: 100, // Mock premium
      expiryDate,
      status: 'active',
      amount
    };
  }

  /**
   * Exercise option
   */
  async exerciseOption(optionId: string, currentPrice: number): Promise<{
    profit: number;
    success: boolean;
  }> {
    // Mock exercise logic
    return {
      profit: 50,
      success: true
    };
  }

  /**
   * Calculate option Greeks (risk metrics)
   */
  calculateGreeks(option: Option, currentPrice: number): {
    delta: number;
    gamma: number;
    theta: number;
    vega: number;
  } {
    // Simplified Greeks calculation
    return {
      delta: option.type === 'call' ? 0.6 : -0.4,
      gamma: 0.05,
      theta: -0.02,
      vega: 0.15
    };
  }
}

export const optionsService = new OptionsService();
