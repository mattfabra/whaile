import { Asset, LendingPosition, BorrowingPosition } from "@/types/wallet";
import { CryptoPrice } from "./types";

// Constants for lending system
export const MAX_LTV_RATIO = 0.75; // 75% max LTV
export const FIXED_LTV_RATIO = 0.45; // Fixed 45% LTV for new implementation
export const LIQUIDATION_THRESHOLD = 0.85; // 85% threshold for liquidation
export const HEALTH_FACTOR_SAFE = 1.1; // Health factor considered safe

// Maps assets to their risk factors (lower means the asset is considered safer)
export const ASSET_RISK_FACTORS: Record<string, number> = {
  'BTC': 0.7, // 70% max LTV for Bitcoin
  'ETH': 0.75, // 75% max LTV for Ethereum
  'USDT': 0.9, // 90% max LTV for stablecoins
  'USDC': 0.9,
  'SOL': 0.65, // 65% max LTV for Solana
  'BNB': 0.7,
  'DOT': 0.6,
  'ADA': 0.6,
  'AVAX': 0.65,
  'MATIC': 0.65,
  'LINK': 0.6,
  'UNI': 0.55,
  'DOGE': 0.4, // Memecoins have lower LTV
  'SHIB': 0.3,
};

// Make this function public so it can be imported in other files
export const getAssetRiskFactor = (asset: string): number => {
  return ASSET_RISK_FACTORS[asset] || 0.5; // Default of 50% for unknown assets
};

// Calculate current collateral value based on current prices
export const calculateCollateralValue = (
  collateralAsset: string,
  collateralAmount: number,
  prices: CryptoPrice[]
): number => {
  const assetPrice = prices.find(p => p.symbol === collateralAsset);
  if (!assetPrice) return collateralAmount; // Fallback if the price is not found
  
  return collateralAmount * assetPrice.price;
};

// Calculate minimum required collateral with 1.25x safety margin
export const calculateRequiredCollateral = (
  borrowAsset: string,
  borrowAmount: number,
  collateralAsset: string,
  prices: CryptoPrice[]
): number => {
  const borrowPrice = prices.find(p => p.symbol === borrowAsset);
  const collateralPrice = prices.find(p => p.symbol === collateralAsset);
  
  if (!borrowPrice || !collateralPrice) return 0;
  
  // Calculate USD value of borrow amount
  const borrowValueUSD = borrowAmount * borrowPrice.price;
  
  // Apply 1.25x safety margin as per new requirements
  const safetyMargin = 1.25;
  const requiredCollateralValueUSD = borrowValueUSD * safetyMargin;
  
  // Convert back to collateral asset amount
  return requiredCollateralValueUSD / collateralPrice.price;
};

// New function to calculate collateral requirements for all user assets
export const calculateCollateralOptionsForUser = (
  borrowAsset: string,
  borrowAmount: number,
  userAssets: Array<{ symbol: string; amount: number }>,
  prices: CryptoPrice[]
): Array<{
  asset: string;
  requiredAmount: number;
  requiredValueUSD: number;
  userBalance: number;
  hasSufficient: boolean;
}> => {
  const borrowPrice = prices.find(p => p.symbol === borrowAsset);
  if (!borrowPrice) return [];

  // Calculate total value needed with safety margin
  const borrowValueUSD = borrowAmount * borrowPrice.price;
  const safetyMargin = 1.25;
  const requiredCollateralValueUSD = borrowValueUSD * safetyMargin;

  return userAssets
    .filter(asset => asset.amount > 0 && asset.symbol !== borrowAsset) // Only show assets user has, exclude borrow asset
    .map(userAsset => {
      const assetPrice = prices.find(p => p.symbol === userAsset.symbol);
      if (!assetPrice) return null;

      const requiredAmount = requiredCollateralValueUSD / assetPrice.price;
      
      return {
        asset: userAsset.symbol,
        requiredAmount,
        requiredValueUSD: requiredCollateralValueUSD,
        userBalance: userAsset.amount,
        hasSufficient: userAsset.amount >= requiredAmount
      };
    })
    .filter(Boolean) // Remove null values
    .sort((a, b) => a!.requiredAmount - b!.requiredAmount); // Sort by required amount (ascending)
};

// Calculate max borrow amount based on collateral
export const calculateMaxBorrowAmount = (
  collateralAsset: string,
  collateralAmount: number,
  borrowAsset: string,
  prices: CryptoPrice[]
): number => {
  const collateralPrice = prices.find(p => p.symbol === collateralAsset);
  const borrowPrice = prices.find(p => p.symbol === borrowAsset);
  
  if (!collateralPrice || !borrowPrice) return 0;
  
  const collateralValue = collateralAmount * collateralPrice.price;
  
  // Use fixed LTV ratio of 45% for maximum borrow amount
  const maxBorrowValueUSD = collateralValue * FIXED_LTV_RATIO;
  
  // Convert to amount of asset being borrowed
  return maxBorrowValueUSD / borrowPrice.price;
};

// Calculate current LTV
export const calculateCurrentLTV = (
  borrowingPosition: BorrowingPosition,
  prices: CryptoPrice[]
): number => {
  const borrowAssetPrice = prices.find(p => p.symbol === borrowingPosition.asset);
  const collateralAssetPrice = prices.find(p => p.symbol === borrowingPosition.collateral.asset);
  
  if (!borrowAssetPrice || !collateralAssetPrice) return 0;
  
  const borrowValue = (borrowingPosition.amount + borrowingPosition.interest) * borrowAssetPrice.price;
  const collateralValue = borrowingPosition.collateral.amount * collateralAssetPrice.price;
  
  return borrowValue / collateralValue;
};

// Calculate health factor of the loan (higher is safer)
export const calculateHealthFactor = (
  borrowingPosition: BorrowingPosition,
  prices: CryptoPrice[]
): number => {
  const ltv = calculateCurrentLTV(borrowingPosition, prices);
  
  if (ltv === 0) return 999; // Value infinitely healthy if LTV is 0
  
  // Use fixed LTV ratio instead of risk-based factor
  return (FIXED_LTV_RATIO * LIQUIDATION_THRESHOLD) / ltv;
};

// Check if a borrowing position is at risk of liquidation
export const isPositionAtRisk = (
  borrowingPosition: BorrowingPosition,
  prices: CryptoPrice[]
): boolean => {
  const healthFactor = calculateHealthFactor(borrowingPosition, prices);
  return healthFactor < HEALTH_FACTOR_SAFE;
};

// Simulate tax rates dynamically based on pool utilization
export const getDynamicInterestRate = (
  asset: string,
  lendingPositions: LendingPosition[],
  borrowingPositions: BorrowingPosition[]
): { lendingApy: number; borrowingApr: number } => {
  // Calculate the total lent and borrowed amounts
  const totalLent = lendingPositions
    .filter(p => p.asset === asset)
    .reduce((sum, position) => sum + position.amount, 0);
  
  const totalBorrowed = borrowingPositions
    .filter(p => p.asset === asset)
    .reduce((sum, position) => sum + position.amount, 0);
  
  // Calculate the utilization rate (0-1)
  const utilizationRate = totalLent > 0 ? Math.min(totalBorrowed / totalLent, 1) : 0;
  
  // Model of interest rate:
  // - Base rate: 1-5%
  // - Variable rate: increases with pool utilization
  const baseRate = asset === 'USDT' || asset === 'USDC' ? 0.02 : 0.01; // 1-2% base
  
  // For lending (borrowing)
  // The rate varies from 1-10% for non-stables and 2-15% for stables
  let lendingRate = baseRate + (utilizationRate * 0.09); // 1-10%
  if (asset === 'USDT' || asset === 'USDC') {
    lendingRate = baseRate + (utilizationRate * 0.13); // 2-15%
  }
  
  // For borrowing
  // The rate is typically higher than the lending rate
  const borrowingRate = lendingRate * 1.3; // 30% higher than the lending rate
  
  return {
    lendingApy: lendingRate * 100, // Convert to percentage
    borrowingApr: borrowingRate * 100 // Convert to percentage
  };
};

// Simulate potential liquidation of collateral
export const simulateLiquidation = (
  borrowingPosition: BorrowingPosition,
  prices: CryptoPrice[]
): {
  shouldLiquidate: boolean;
  liquidationAmount: number;
  remainingCollateral: number;
} => {
  const healthFactor = calculateHealthFactor(borrowingPosition, prices);
  
  if (healthFactor >= HEALTH_FACTOR_SAFE) {
    return {
      shouldLiquidate: false,
      liquidationAmount: 0,
      remainingCollateral: borrowingPosition.collateral.amount
    };
  }
  
  // Calculate how much collateral is needed to restore health
  const borrowAssetPrice = prices.find(p => p.symbol === borrowingPosition.asset);
  const collateralAssetPrice = prices.find(p => p.symbol === borrowingPosition.collateral.asset);
  
  if (!borrowAssetPrice || !collateralAssetPrice) {
    return {
      shouldLiquidate: false,
      liquidationAmount: 0,
      remainingCollateral: borrowingPosition.collateral.amount
    };
  }
  
  const borrowValue = (borrowingPosition.amount + borrowingPosition.interest) * borrowAssetPrice.price;
  const collateralValue = borrowingPosition.collateral.amount * collateralAssetPrice.price;
  const riskFactor = getAssetRiskFactor(borrowingPosition.collateral.asset);
  
  // Calculate the collateral value needed for a healthy health factor
  const requiredCollateralValue = borrowValue / (riskFactor * LIQUIDATION_THRESHOLD / HEALTH_FACTOR_SAFE);
  
  // If we need more collateral than we have, liquidate everything
  if (requiredCollateralValue > collateralValue) {
    return {
      shouldLiquidate: true,
      liquidationAmount: borrowingPosition.collateral.amount,
      remainingCollateral: 0
    };
  }
  
  // Otherwise, liquidate only what is needed
  const liquidationValue = collateralValue - requiredCollateralValue;
  const liquidationAmount = liquidationValue / collateralAssetPrice.price;
  
  return {
    shouldLiquidate: true,
    liquidationAmount: liquidationAmount,
    remainingCollateral: borrowingPosition.collateral.amount - liquidationAmount
  };
};

// Calculate overall loan-to-value ratio for all borrowing positions
export const getLoanToValue = (
  borrowingPositions: BorrowingPosition[],
  prices: CryptoPrice[]
): number => {
  if (borrowingPositions.length === 0 || prices.length === 0) return 0;
  
  // Sum up total borrowed value and total collateral value
  let totalBorrowedValue = 0;
  let totalCollateralValue = 0;
  
  borrowingPositions.forEach(position => {
    const borrowAssetPrice = prices.find(p => p.symbol === position.asset)?.price || 1;
    const collateralAssetPrice = prices.find(p => p.symbol === position.collateral.asset)?.price || 1;
    
    totalBorrowedValue += (position.amount + position.interest) * borrowAssetPrice;
    totalCollateralValue += position.collateral.amount * collateralAssetPrice;
  });
  
  // Calculate LTV as a percentage
  return totalCollateralValue > 0 ? (totalBorrowedValue / totalCollateralValue) * 100 : 0;
};
