
import { v4 as uuidv4 } from 'uuid';
import { LendingPosition } from "@/types/wallet";
import { 
  loadLendingPositions,
  saveLendingPositions
} from "../storage";
import { getTokenLiquidity } from "../calculations";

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
