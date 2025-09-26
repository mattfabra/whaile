
import { usePortfolioInitialization } from "./usePortfolioInitialization";
import { useLendingOperations } from "./useLendingOperations";
import { useBorrowingOperations } from "./useBorrowingOperations";

export const usePortfolioState = () => {
  const portfolioInit = usePortfolioInitialization();
  const lendingOps = useLendingOperations();
  const borrowingOps = useBorrowingOperations(0, []); // Use default values initially

  // Create a wrapper for createBorrowingPosition that accepts assets
  const createBorrowingPositionWrapper = (assets: any[]) => 
    (asset: string, amount: number, apr: number, collateralAsset: string, collateralAmount: number) =>
      borrowingOps.createBorrowingPosition(asset, amount, apr, collateralAsset, collateralAmount, assets);

  return {
    // Portfolio initialization
    initialized: portfolioInit.initialized,
    setInitialized: portfolioInit.setInitialized,
    stakingPositions: portfolioInit.stakingPositions,
    setStakingPositions: portfolioInit.setStakingPositions,
    
    // Lending operations
    lendingPositions: lendingOps.lendingPositions,
    setLendingPositions: lendingOps.setLendingPositions,
    createLendingPosition: lendingOps.createLendingPosition,
    withdrawLending: lendingOps.withdrawLending,
    
    // Borrowing operations
    borrowingPositions: borrowingOps.borrowingPositions,
    setBorrowingPositions: borrowingOps.setBorrowingPositions,
    createBorrowingPositionWrapper, // Return the wrapper instead
    repayBorrowing: borrowingOps.repayBorrowing
  };
};
