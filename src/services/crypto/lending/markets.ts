
import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { getDynamicInterestRate } from "./interestRates";

// Get available lending markets with dynamic rates
export const getAvailableLendingMarkets = (
  lendingPositions: LendingPosition[],
  borrowingPositions: BorrowingPosition[]
): { asset: string; apy: number; liquidity: number; utilized: number }[] => {
  const supportedAssets = ['ETH', 'USDT', 'BTC', 'SOL', 'USDC'];
  
  return supportedAssets.map(asset => {
    const { lendingApy } = getDynamicInterestRate(asset, lendingPositions, borrowingPositions);
    
    // Calculate total liquidity and utilization
    const totalLent = lendingPositions
      .filter(p => p.asset === asset)
      .reduce((sum, pos) => sum + pos.amount, 0);
    
    const totalBorrowed = borrowingPositions
      .filter(p => p.asset === asset)
      .reduce((sum, pos) => sum + pos.amount, 0);
    
    const utilizedPercentage = totalLent > 0 ? (totalBorrowed / totalLent) * 100 : 0;
    
    // Add some fake liquidity for presentation purposes
    const fakeLiquidity = {
      'ETH': 240,
      'USDT': 500000,
      'BTC': 18,
      'SOL': 15000,
      'USDC': 450000
    }[asset] || 1000;
    
    const totalLiquidity = fakeLiquidity + totalLent;
    
    return {
      asset,
      apy: lendingApy,
      liquidity: totalLiquidity,
      utilized: utilizedPercentage
    };
  });
};

// Get available borrowing markets with dynamic rates
export const getAvailableBorrowingMarkets = (
  lendingPositions: LendingPosition[],
  borrowingPositions: BorrowingPosition[]
): { asset: string; apr: number; available: number }[] => {
  const supportedAssets = ['ETH', 'USDT', 'BTC', 'SOL', 'USDC'];
  
  return supportedAssets.map(asset => {
    const { borrowingApr } = getDynamicInterestRate(asset, lendingPositions, borrowingPositions);
    
    // Calculate total liquidity and utilization
    const totalLent = lendingPositions
      .filter(p => p.asset === asset)
      .reduce((sum, pos) => sum + pos.amount, 0);
    
    const totalBorrowed = borrowingPositions
      .filter(p => p.asset === asset)
      .reduce((sum, pos) => sum + pos.amount, 0);
    
    // Add some fake liquidity for presentation purposes
    const fakeLiquidity = {
      'ETH': 240,
      'USDT': 500000,
      'BTC': 18,
      'SOL': 15000,
      'USDC': 450000
    }[asset] || 1000;
    
    const totalLiquidity = fakeLiquidity + totalLent;
    const available = Math.max(0, totalLiquidity - totalBorrowed);
    
    return {
      asset,
      apr: borrowingApr,
      available
    };
  });
};
