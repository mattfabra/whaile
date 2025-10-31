/**
 * Perpetual Futures Service
 * Provides leveraged perpetual contract trading
 */

export interface PerpetualPosition {
  id: string;
  asset: string;
  side: 'long' | 'short';
  size: number;
  entryPrice: number;
  leverage: number;
  margin: number;
  liquidationPrice: number;
  unrealizedPnL: number;
  fundingRate: number;
}

export interface PerpetualOrder {
  type: 'market' | 'limit' | 'stop';
  side: 'long' | 'short';
  size: number;
  price?: number;
  stopPrice?: number;
  leverage: number;
}

class PerpetualsService {
  private readonly MAX_LEVERAGE = 100;
  private readonly MAINTENANCE_MARGIN = 0.5; // 0.5%

  /**
   * Open perpetual position
   */
  async openPosition(
    asset: string,
    order: PerpetualOrder,
    currentPrice: number
  ): Promise<PerpetualPosition> {
    const entryPrice = order.type === 'market' ? currentPrice : order.price!;
    const margin = (order.size * entryPrice) / order.leverage;
    const liquidationPrice = this.calculateLiquidationPrice(
      entryPrice,
      order.leverage,
      order.side
    );

    return {
      id: `perp-${Date.now()}`,
      asset,
      side: order.side,
      size: order.size,
      entryPrice,
      leverage: order.leverage,
      margin,
      liquidationPrice,
      unrealizedPnL: 0,
      fundingRate: 0.0001 // 0.01% per 8 hours
    };
  }

  /**
   * Calculate liquidation price
   */
  calculateLiquidationPrice(
    entryPrice: number,
    leverage: number,
    side: 'long' | 'short'
  ): number {
    const maintenanceMargin = this.MAINTENANCE_MARGIN / 100;
    const liquidationPercentage = 1 - (1 / leverage) - maintenanceMargin;
    
    if (side === 'long') {
      return entryPrice * (1 - liquidationPercentage);
    } else {
      return entryPrice * (1 + liquidationPercentage);
    }
  }

  /**
   * Calculate unrealized PnL
   */
  calculateUnrealizedPnL(
    position: PerpetualPosition,
    currentPrice: number
  ): number {
    const priceDiff = position.side === 'long'
      ? currentPrice - position.entryPrice
      : position.entryPrice - currentPrice;
    
    return (priceDiff / position.entryPrice) * position.margin * position.leverage;
  }

  /**
   * Calculate funding payment
   */
  calculateFundingPayment(
    position: PerpetualPosition,
    hours: number
  ): number {
    const periods = hours / 8; // Funding every 8 hours
    const notionalValue = position.size * position.entryPrice;
    return notionalValue * position.fundingRate * periods;
  }

  /**
   * Check if position should be liquidated
   */
  shouldLiquidate(
    position: PerpetualPosition,
    currentPrice: number
  ): boolean {
    if (position.side === 'long') {
      return currentPrice <= position.liquidationPrice;
    } else {
      return currentPrice >= position.liquidationPrice;
    }
  }

  /**
   * Close position
   */
  async closePosition(
    position: PerpetualPosition,
    currentPrice: number
  ): Promise<{
    realizedPnL: number;
    fees: number;
    netProfit: number;
  }> {
    const unrealizedPnL = this.calculateUnrealizedPnL(position, currentPrice);
    const fees = position.size * currentPrice * 0.001; // 0.1% closing fee
    const netProfit = unrealizedPnL - fees;

    return {
      realizedPnL: unrealizedPnL,
      fees,
      netProfit
    };
  }

  /**
   * Add margin to position
   */
  async addMargin(
    position: PerpetualPosition,
    additionalMargin: number
  ): Promise<PerpetualPosition> {
    const newMargin = position.margin + additionalMargin;
    const newLeverage = (position.size * position.entryPrice) / newMargin;
    const newLiquidationPrice = this.calculateLiquidationPrice(
      position.entryPrice,
      newLeverage,
      position.side
    );

    return {
      ...position,
      margin: newMargin,
      leverage: newLeverage,
      liquidationPrice: newLiquidationPrice
    };
  }
}

export const perpetualsService = new PerpetualsService();
