
import { v4 as uuidv4 } from 'uuid';
import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { 
  loadLendingPositions,
  saveLendingPositions,
  loadBorrowingPositions,
  saveBorrowingPositions
} from "./storage";
import { calculateAccumulatedInterest, getTokenLiquidity } from "./calculations";

// Create a new lending position
export const createLendingPosition = (
  asset: string, 
  amount: number, 
  apy: number
): LendingPosition => {
  const currentPositions = loadLendingPositions();
  
  const newPosition: LendingPosition = {
    id: uuidv4(),
    asset,
    amount,
    apy,
    startDate: new Date().toISOString(),
    interest: 0,
  };
  
  const updatedPositions = [newPosition, ...currentPositions];
  saveLendingPositions(updatedPositions);
  
  // Trigger portfolio update event
  window.dispatchEvent(new CustomEvent('portfolio-updated', {
    detail: { source: 'lending-position-created' }
  }));
  
  return newPosition;
};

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

// Withdraw from a lending position
export const withdrawLendingPosition = (
  id: string, 
  amount: number
): { success: boolean, newPosition?: LendingPosition, removedPosition?: boolean } => {
  console.log("Processing withdrawal for position:", id, "amount:", amount);
  
  const positions = loadLendingPositions();
  const positionIndex = positions.findIndex(p => p.id === id);
  
  if (positionIndex === -1) {
    console.error("Position not found:", id);
    return { success: false };
  }
  
  const position = positions[positionIndex];
  const totalAvailable = position.amount + position.interest;
  
  console.log("Position details:", { 
    principal: position.amount, 
    interest: position.interest, 
    totalAvailable,
    requestedAmount: amount 
  });
  
  // Check if withdrawal amount is valid
  if (amount > totalAvailable) {
    console.error("Withdrawal amount exceeds available funds:", amount, ">", totalAvailable);
    return { success: false };
  }
  
  // IMPROVED: More lenient liquidity check (50% instead of 10%)
  const tokenSymbol = position.asset;
  const poolLiquidity = getTokenLiquidity(tokenSymbol);
  
  if (amount > poolLiquidity * 0.5) { // Increased from 0.1 to 0.5 (50% of pool)
    console.error("Insufficient pool liquidity:", amount, ">", poolLiquidity * 0.5);
    return { success: false };
  }
  
  let updatedPositions: LendingPosition[];
  let removedPosition = false;
  
  // If withdrawing all, remove the position
  if (amount >= totalAvailable) {
    console.log("Full withdrawal - removing position");
    updatedPositions = positions.filter(p => p.id !== id);
    removedPosition = true;
  } else {
    // If partial withdrawal, update the position
    console.log("Partial withdrawal - updating position");
    const remainingAmount = totalAvailable - amount;
    const updatedPosition = {
      ...position,
      amount: remainingAmount,
      interest: 0 // Reset interest after partial withdrawal
    };
    
    updatedPositions = [...positions];
    updatedPositions[positionIndex] = updatedPosition;
  }
  
  saveLendingPositions(updatedPositions);
  
  // Trigger portfolio update event
  window.dispatchEvent(new CustomEvent('portfolio-updated', {
    detail: { source: 'lending-position-updated' }
  }));
  
  console.log("Withdrawal successful");
  return { 
    success: true, 
    newPosition: removedPosition ? undefined : updatedPositions[positionIndex],
    removedPosition
  };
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
