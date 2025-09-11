import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { loadLendingPositions, loadBorrowingPositions, saveLendingPositions, saveBorrowingPositions } from "./storage";

// Clean invalid positions from storage
export const cleanInvalidPositions = (): { 
  removedLending: number, 
  removedBorrowing: number 
} => {
  const lendingPositions = loadLendingPositions();
  const borrowingPositions = loadBorrowingPositions();
  
  // Filter out positions with invalid asset data
  const validLendingPositions = lendingPositions.filter(pos => {
    if (!pos.asset || typeof pos.asset !== 'string') {
      console.warn("🧹 [CLEANUP] Removing invalid lending position:", pos);
      return false;
    }
    return true;
  });
  
  const validBorrowingPositions = borrowingPositions.filter(pos => {
    if (!pos.asset || typeof pos.asset !== 'string') {
      console.warn("🧹 [CLEANUP] Removing invalid borrowing position:", pos);
      return false;
    }
    return true;
  });
  
  const removedLending = lendingPositions.length - validLendingPositions.length;
  const removedBorrowing = borrowingPositions.length - validBorrowingPositions.length;
  
  // Save cleaned data back to storage
  if (removedLending > 0) {
    saveLendingPositions(validLendingPositions);
    console.log(`🧹 [CLEANUP] Removed ${removedLending} invalid lending positions`);
  }
  
  if (removedBorrowing > 0) {
    saveBorrowingPositions(validBorrowingPositions);
    console.log(`🧹 [CLEANUP] Removed ${removedBorrowing} invalid borrowing positions`);
  }
  
  return { removedLending, removedBorrowing };
};

// Validate a single position has required fields
export const validatePosition = (position: LendingPosition | BorrowingPosition): boolean => {
  if (!position.asset || typeof position.asset !== 'string') {
    return false;
  }
  
  if (!position.amount || typeof position.amount !== 'number' || position.amount <= 0) {
    return false;
  }
  
  if (!position.id || typeof position.id !== 'string') {
    return false;
  }
  
  return true;
};

// Auto-cleanup that runs on app initialization
export const initializeDataCleanup = (): void => {
  console.log("🧹 [CLEANUP] Running initial data validation...");
  const result = cleanInvalidPositions();
  
  if (result.removedLending > 0 || result.removedBorrowing > 0) {
    console.warn(`🧹 [CLEANUP] Cleaned up ${result.removedLending + result.removedBorrowing} invalid positions on startup`);
    
    // Trigger portfolio update after cleanup
    window.dispatchEvent(new CustomEvent('portfolio-updated', {
      detail: { source: 'data-cleanup' }
    }));
  } else {
    console.log("✅ [CLEANUP] All positions are valid");
  }
};