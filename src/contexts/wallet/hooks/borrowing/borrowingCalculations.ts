
export const borrowingCalculations = {
  calculateCollateralValue: (
    collateralAmount: number,
    collateralAsset: string,
    prices: Array<{ symbol: string; price: number }>
  ): number => {
    const collateralPrice = prices.find(p => p.symbol === collateralAsset)?.price || 1;
    const collateralValue = collateralAmount * collateralPrice;
    
    console.log("💰 [BORROWING] Collateral value calculation:", {
      price: collateralPrice,
      amount: collateralAmount,
      totalValue: collateralValue
    });
    
    return collateralValue;
  },

  calculateTotalDebt: (principal: number, interest: number): number => {
    return principal + interest;
  }
};
