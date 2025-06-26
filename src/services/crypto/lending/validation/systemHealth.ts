
import { Asset, LendingPosition, BorrowingPosition } from "@/types/wallet";
import { SystemIntegrityChecker, SystemIntegrityReport } from "./systemIntegrity";

// Backward compatibility wrapper for existing systemHealthCheck function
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
  console.log("🏥 [LEGACY HEALTH CHECK] Using legacy wrapper - consider migrating to SystemIntegrityChecker");
  
  const integrityReport = SystemIntegrityChecker.performFullCheck(
    assets, lendingPositions, borrowingPositions, 0 // No balance provided in legacy call
  );
  
  return {
    healthy: integrityReport.healthy,
    issues: [...integrityReport.criticalIssues, ...integrityReport.warnings],
    summary: {
      totalAssets: integrityReport.summary.totalAssets,
      totalLending: integrityReport.summary.totalLending,
      totalBorrowing: integrityReport.summary.totalBorrowing,
      activeLendingPositions: integrityReport.summary.activeLendingPositions,
      activeBorrowingPositions: integrityReport.summary.activeBorrowingPositions
    }
  };
};

// New enhanced health check function
export const performEnhancedHealthCheck = (
  assets: Asset[],
  lendingPositions: LendingPosition[],
  borrowingPositions: BorrowingPosition[],
  balance: number,
  prices: { symbol: string; price: number }[] = []
): SystemIntegrityReport => {
  return SystemIntegrityChecker.performFullCheck(
    assets, lendingPositions, borrowingPositions, balance, prices
  );
};

// System cleanup function
export const cleanupSystemHealth = (
  assets: Asset[],
  lendingPositions: LendingPosition[],
  borrowingPositions: BorrowingPosition[]
) => {
  return SystemIntegrityChecker.cleanupSystem(assets, lendingPositions, borrowingPositions);
};
