
import { Asset, LendingPosition, BorrowingPosition } from "@/types/wallet";

// Health check for the entire lending/borrowing system
export const systemHealthCheck = (
  assets: Asset[],
  lendingPositions: LendingPosition[],
  borrowingPositions: BorrowingPosition[]
): {
  healthy: boolean;
  issues: string[];
  summary: {
    totalAssets: number;
    totalLending: number;
    totalBorrowing: number;
    activeLendingPositions: number;
    activeBorrowingPositions: number;
  };
} => {
  const issues: string[] = [];
  
  // Check for negative balances
  const negativeBalances = assets.filter(asset => asset.amount < 0);
  if (negativeBalances.length > 0) {
    issues.push(`Saldos negativos detectados: ${negativeBalances.map(a => a.symbol).join(', ')}`);
  }
  
  // Check for positions without corresponding assets
  const orphanedLending = lendingPositions.filter(pos => 
    !assets.some(asset => asset.symbol === pos.asset) && pos.amount > 0
  );
  if (orphanedLending.length > 0) {
    issues.push(`Posições de empréstimo órfãs: ${orphanedLending.length}`);
  }
  
  const orphanedBorrowing = borrowingPositions.filter(pos => 
    !assets.some(asset => asset.symbol === pos.collateral.asset) && pos.amount > 0
  );
  if (orphanedBorrowing.length > 0) {
    issues.push(`Posições de colateral órfãs: ${orphanedBorrowing.length}`);
  }
  
  const summary = {
    totalAssets: assets.reduce((sum, asset) => sum + asset.value, 0),
    totalLending: lendingPositions.reduce((sum, pos) => sum + pos.amount + pos.interest, 0),
    totalBorrowing: borrowingPositions.reduce((sum, pos) => sum + pos.amount + pos.interest, 0),
    activeLendingPositions: lendingPositions.length,
    activeBorrowingPositions: borrowingPositions.length
  };
  
  console.log("🏥 [HEALTH CHECK] System summary:", summary);
  if (issues.length > 0) {
    console.warn("⚠️ [HEALTH CHECK] Issues found:", issues);
  } else {
    console.log("✅ [HEALTH CHECK] System healthy");
  }
  
  return {
    healthy: issues.length === 0,
    issues,
    summary
  };
};
