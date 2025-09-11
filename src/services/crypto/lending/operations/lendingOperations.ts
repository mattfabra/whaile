
import { v4 as uuidv4 } from 'uuid';
import { LendingPosition } from "@/types/wallet";
import { 
  loadLendingPositions,
  saveLendingPositions
} from "../storage";
import { getTokenLiquidity, calculateAccumulatedInterest } from "../calculations";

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
  console.log("🏦 [LENDING WITHDRAW] Processing withdrawal:", { id, amount });
  
  const positions = loadLendingPositions();
  const positionIndex = positions.findIndex(p => p.id === id);
  
  if (positionIndex === -1) {
    console.error("❌ [LENDING WITHDRAW] Position not found:", id);
    return { success: false };
  }
  
  const position = positions[positionIndex];
  
  // Calculate real-time accumulated interest
  const currentInterest = calculateAccumulatedInterest(position);
  const totalAvailable = position.amount + currentInterest;
  
  console.log("🏦 [LENDING WITHDRAW] Position details:", { 
    asset: position.asset,
    principal: position.amount, 
    storedInterest: position.interest,
    calculatedInterest: currentInterest, 
    totalAvailable,
    requestedAmount: amount 
  });
  
  // Check if withdrawal amount is valid
  if (amount > totalAvailable + 1e-5) { // Use same tolerance as financial validation
    console.error("❌ [LENDING WITHDRAW] Withdrawal amount exceeds available funds:", {
      requested: amount,
      available: totalAvailable,
      difference: amount - totalAvailable
    });
    return { success: false };
  }
  
  // Enhanced liquidity check with detailed logging
  const tokenSymbol = position.asset;
  const poolLiquidity = getTokenLiquidity(tokenSymbol);
  
  console.log("💧 [LENDING WITHDRAW] Liquidity check:", {
    token: tokenSymbol,
    poolLiquidity,
    requestedAmount: amount,
    liquidityThreshold: poolLiquidity * 0.9, // Increased from 0.5 to 0.9 for testing
    hasEnoughLiquidity: amount <= poolLiquidity * 0.9
  });
  
  // Temporarily relaxed liquidity check (90% instead of 50%)
  if (amount > poolLiquidity * 0.9) {
    console.error("❌ [LENDING WITHDRAW] Insufficient pool liquidity:", {
      requested: amount,
      available: poolLiquidity * 0.9,
      poolTotal: poolLiquidity,
      percentage: (amount / poolLiquidity * 100).toFixed(2) + "%"
    });
    return { success: false };
  }
  
  let updatedPositions: LendingPosition[];
  let removedPosition = false;
  
  // If withdrawing all (with tolerance), remove the position
  if (amount >= totalAvailable - 1e-5) {
    console.log("🏦 [LENDING WITHDRAW] Full withdrawal - removing position");
    updatedPositions = positions.filter(p => p.id !== id);
    removedPosition = true;
  } else {
    // If partial withdrawal, update the position
    console.log("🏦 [LENDING WITHDRAW] Partial withdrawal - updating position");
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
  
  console.log("🏦 [LENDING WITHDRAW] Position updated successfully");
  
  // Trigger portfolio update event
  window.dispatchEvent(new CustomEvent('portfolio-updated', {
    detail: { source: 'lending-position-updated' }
  }));
  
  console.log("✅ [LENDING WITHDRAW] Withdrawal completed successfully");
  return { 
    success: true, 
    newPosition: removedPosition ? undefined : updatedPositions[positionIndex],
    removedPosition
  };
};
