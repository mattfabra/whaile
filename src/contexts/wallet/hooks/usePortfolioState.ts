
import { usePortfolioInitialization } from "./usePortfolioInitialization";
import { useLendingOperations } from "./useLendingOperations";
import { useBorrowingOperations } from "./useBorrowingOperations";

export const usePortfolioState = () => {
  const portfolioInit = usePortfolioInitialization();
  const lendingOps = useLendingOperations();
  const borrowingOps = useBorrowingOperations();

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
    createBorrowingPosition: borrowingOps.createBorrowingPosition,
    repayBorrowing: borrowingOps.repayBorrowing
  };
};
