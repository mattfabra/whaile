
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
  const positions = loadLendingPositions();
  const positionIndex = positions.findIndex(p => p.id === id);
  
  if (positionIndex === -1) {
    return { success: false };
  }
  
  const position = positions[positionIndex];
  
  // Check if withdrawal amount is valid
  if (amount > position.amount + position.interest) {
    return { success: false };
  }
  
  // Check if there's enough liquidity in the pool
  const tokenSymbol = position.asset;
  const poolLiquidity = getTokenLiquidity(tokenSymbol);
  
  // Simplified liquidity check (in a real system this would be more complex)
  if (amount > poolLiquidity * 0.1) { // Limiting withdrawals to 10% of pool
    return { success: false };
  }
  
  let updatedPositions: LendingPosition[];
  let removedPosition = false;
  
  // If withdrawing all, remove the position
  if (amount >= position.amount + position.interest) {
    updatedPositions = positions.filter(p => p.id !== id);
    removedPosition = true;
  } else {
    // If partial withdrawal, update the position
    const updatedPosition = {
      ...position,
      amount: position.amount + position.interest - amount
    };
    
    updatedPositions = [...positions];
    updatedPositions[positionIndex] = updatedPosition;
  }
  
  saveLendingPositions(updatedPositions);
  
  // Trigger portfolio update event
  window.dispatchEvent(new CustomEvent('portfolio-updated', {
    detail: { source: 'lending-position-updated' }
  }));
  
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
  const positions = loadBorrowingPositions();
  const positionIndex = positions.findIndex(p => p.id === id);
  
  if (positionIndex === -1) {
    return { success: false };
  }
  
  const position = positions[positionIndex];
  
  // Check if repayment amount is valid
  if (amount > position.amount) {
    return { success: false };
  }
  
  let updatedPositions: BorrowingPosition[];
  let removedPosition = false;
  
  // If repaying all, remove the position
  if (amount === position.amount) {
    updatedPositions = positions.filter(p => p.id !== id);
    removedPosition = true;
  } else {
    // If partial repayment, update the position
    const updatedPosition = {
      ...position,
      amount: position.amount - amount
    };
    
    updatedPositions = [...positions];
    updatedPositions[positionIndex] = updatedPosition;
  }
  
  saveBorrowingPositions(updatedPositions);
  
  // Trigger portfolio update event
  window.dispatchEvent(new CustomEvent('portfolio-updated', {
    detail: { source: 'borrowing-position-updated' }
  }));
  
  return { 
    success: true, 
    newPosition: removedPosition ? undefined : updatedPositions[positionIndex],
    removedPosition
  };
};
