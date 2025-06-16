
import { v4 as uuidv4 } from 'uuid';
import { BorrowingPosition } from "@/types/wallet";
import { 
  loadBorrowingPositions,
  saveBorrowingPositions
} from "../storage";

// Create a new borrowing position
export const createBorrowingPosition = (
  asset: string, 
  amount: number, 
  apr: number,
  collateralAsset: string,
  collateralAmount: number,
  collateralValue: number
): BorrowingPosition => {
  const currentPositions = loadBorrowingPositions();
  
  const newPosition: BorrowingPosition = {
    id: uuidv4(),
    asset,
    amount,
    apr,
    startDate: new Date().toISOString(),
    interest: 0,
    collateral: {
      asset: collateralAsset,
      amount: collateralAmount,
      value: collateralValue
    }
  };
  
  const updatedPositions = [newPosition, ...currentPositions];
  saveBorrowingPositions(updatedPositions);
  
  // Trigger portfolio update event
  window.dispatchEvent(new CustomEvent('portfolio-updated', {
    detail: { source: 'borrowing-position-created' }
  }));
  
  return newPosition;
};

// Repay a borrowing position
export const repayBorrowingPosition = (
  id: string, 
  amount: number
): { success: boolean, newPosition?: BorrowingPosition, removedPosition?: boolean } => {
  console.log("Processing repayment for position:", id, "amount:", amount);
  
  const positions = loadBorrowingPositions();
  const positionIndex = positions.findIndex(p => p.id === id);
  
  if (positionIndex === -1) {
    console.error("Position not found:", id);
    return { success: false };
  }
  
  const position = positions[positionIndex];
  const totalDebt = position.amount + position.interest;
  
  console.log("Position debt details:", { 
    principal: position.amount, 
    interest: position.interest, 
    totalDebt,
    repaymentAmount: amount 
  });
  
  // Check if repayment amount is valid
  if (amount > totalDebt) {
    console.error("Repayment amount exceeds total debt:", amount, ">", totalDebt);
    return { success: false };
  }
  
  let updatedPositions: BorrowingPosition[];
  let removedPosition = false;
  
  // If repaying all or amount equals total debt, remove the position
  if (amount >= totalDebt) {
    console.log("Full repayment - removing position and returning collateral");
    updatedPositions = positions.filter(p => p.id !== id);
    removedPosition = true;
  } else {
    // If partial repayment, update the position
    console.log("Partial repayment - updating position");
    const remainingDebt = totalDebt - amount;
    const updatedPosition = {
      ...position,
      amount: remainingDebt,
      interest: 0 // Reset interest after partial repayment
    };
    
    updatedPositions = [...positions];
    updatedPositions[positionIndex] = updatedPosition;
  }
  
  saveBorrowingPositions(updatedPositions);
  
  // Trigger portfolio update event
  window.dispatchEvent(new CustomEvent('portfolio-updated', {
    detail: { source: 'borrowing-position-updated' }
  }));
  
  console.log("Repayment successful");
  return { 
    success: true, 
    newPosition: removedPosition ? undefined : updatedPositions[positionIndex],
    removedPosition
  };
};
