export interface ImpermanentLossData {
  currentValue: number;
  holdValue: number;
  impermanentLoss: number;
  impermanentLossPercentage: number;
  feesEarned: number;
  netProfitLoss: number;
  priceRatio: number;
  priceRatioChange: number;
}

class ImpermanentLossService {
  /**
   * Calculate impermanent loss for a liquidity position
   * Formula: IL = 2 * sqrt(price_ratio) / (1 + price_ratio) - 1
   */
  calculateImpermanentLoss(
    initialToken0Amount: number,
    initialToken1Amount: number,
    initialToken0Price: number,
    initialToken1Price: number,
    currentToken0Amount: number,
    currentToken1Amount: number,
    currentToken0Price: number,
    currentToken1Price: number,
    feesEarned: number = 0
  ): ImpermanentLossData {
    // Initial value of position
    const initialValue = 
      (initialToken0Amount * initialToken0Price) + 
      (initialToken1Amount * initialToken1Price);

    // Current value if held (not providing liquidity)
    const holdValue = 
      (initialToken0Amount * currentToken0Price) + 
      (initialToken1Amount * currentToken1Price);

    // Current value in pool
    const currentValue = 
      (currentToken0Amount * currentToken0Price) + 
      (currentToken1Amount * currentToken1Price);

    // Price ratio change
    const initialRatio = initialToken0Price / initialToken1Price;
    const currentRatio = currentToken0Price / currentToken1Price;
    const priceRatioChange = ((currentRatio - initialRatio) / initialRatio) * 100;

    // Impermanent loss calculation
    const priceRatio = currentToken0Price / initialToken0Price;
    const ilMultiplier = (2 * Math.sqrt(priceRatio)) / (1 + priceRatio) - 1;
    const impermanentLoss = initialValue * ilMultiplier;
    const impermanentLossPercentage = ilMultiplier * 100;

    // Net profit/loss (including fees)
    const netProfitLoss = (currentValue - initialValue) + feesEarned;

    return {
      currentValue,
      holdValue,
      impermanentLoss,
      impermanentLossPercentage,
      feesEarned,
      netProfitLoss,
      priceRatio,
      priceRatioChange
    };
  }

  /**
   * Calculate impermanent loss based on price change percentage
   * Simplified formula for quick estimation
   */
  estimateILFromPriceChange(priceChangePercentage: number): number {
    const ratio = 1 + (priceChangePercentage / 100);
    const ilMultiplier = (2 * Math.sqrt(ratio)) / (1 + ratio) - 1;
    return ilMultiplier * 100;
  }

  /**
   * Calculate fees needed to offset impermanent loss
   */
  calculateBreakEvenFees(
    impermanentLoss: number,
    currentValue: number
  ): number {
    return Math.abs(impermanentLoss);
  }

  /**
   * Estimate time to recover IL through fees
   */
  estimateRecoveryTime(
    impermanentLoss: number,
    dailyFeeRate: number,
    currentValue: number
  ): number {
    if (dailyFeeRate <= 0 || impermanentLoss >= 0) return 0;
    
    const feesNeeded = Math.abs(impermanentLoss);
    const dailyFees = currentValue * (dailyFeeRate / 100);
    
    return Math.ceil(feesNeeded / dailyFees);
  }

  /**
   * Get IL risk level based on percentage
   */
  getILRiskLevel(ilPercentage: number): {
    level: 'low' | 'medium' | 'high' | 'critical';
    color: string;
    message: string;
  } {
    const absIL = Math.abs(ilPercentage);

    if (absIL < 1) {
      return {
        level: 'low',
        color: 'text-green-500',
        message: 'Minimal impermanent loss'
      };
    } else if (absIL < 5) {
      return {
        level: 'medium',
        color: 'text-yellow-500',
        message: 'Moderate impermanent loss'
      };
    } else if (absIL < 20) {
      return {
        level: 'high',
        color: 'text-orange-500',
        message: 'High impermanent loss'
      };
    } else {
      return {
        level: 'critical',
        color: 'text-red-500',
        message: 'Critical impermanent loss'
      };
    }
  }
}

export const impermanentLossService = new ImpermanentLossService();
