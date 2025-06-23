
import { Asset, LendingPosition, BorrowingPosition } from "@/types/wallet";
import { FIXED_LTV_RATIO } from "@/services/crypto/ltvService";
import { hasEnoughBalanceForLending, formatDecimal } from "@/lib/utils";

// Validation utilities for lending/borrowing operations
export const validateLendingOperation = (
  asset: string,
  amount: number,
  userAssets: Asset[]
): { valid: boolean; message?: string } => {
  console.log("🔍 [VALIDATION] Validating lending operation:", { asset, amount });
  
  if (amount <= 0) {
    return { valid: false, message: "Valor deve ser maior que zero" };
  }
  
  const userAsset = userAssets.find(a => a.symbol === asset);
  if (!userAsset || !hasEnoughBalanceForLending(userAsset.amount, amount)) {
    return { 
      valid: false, 
      message: `Saldo insuficiente. Você tem ${formatDecimal(userAsset?.amount || 0)} ${asset}, mas precisa de ${formatDecimal(amount)}` 
    };
  }
  
  console.log("✅ [VALIDATION] Lending operation valid");
  return { valid: true };
};

export const validateBorrowingOperation = (
  asset: string,
  amount: number,
  collateralAsset: string,
  collateralAmount: number,
  userAssets: Asset[],
  prices: { symbol: string; price: number }[]
): { valid: boolean; message?: string; requiredCollateral?: number } => {
  console.log("🔍 [VALIDATION] Validating borrowing operation:", {
    asset,
    amount,
    collateralAsset,
    collateralAmount
  });
  
  if (amount <= 0) {
    return { valid: false, message: "Valor do empréstimo deve ser maior que zero" };
  }
  
  if (collateralAmount <= 0) {
    return { valid: false, message: "Valor do colateral deve ser maior que zero" };
  }
  
  // Check if user has enough collateral using enhanced tolerance for lending
  const userCollateralAsset = userAssets.find(a => a.symbol === collateralAsset);
  if (!userCollateralAsset || !hasEnoughBalanceForLending(userCollateralAsset.amount, collateralAmount)) {
    return {
      valid: false,
      message: `Colateral insuficiente. Você tem ${formatDecimal(userCollateralAsset?.amount || 0)} ${collateralAsset}, mas precisa de ${formatDecimal(collateralAmount)}`
    };
  }
  
  // Calculate required collateral based on LTV
  const borrowPrice = prices.find(p => p.symbol === asset)?.price || 0;
  const collateralPrice = prices.find(p => p.symbol === collateralAsset)?.price || 0;
  
  if (borrowPrice === 0 || collateralPrice === 0) {
    return { valid: false, message: "Não foi possível obter preços dos ativos" };
  }
  
  const borrowValueUsd = amount * borrowPrice;
  const requiredCollateralValue = borrowValueUsd / FIXED_LTV_RATIO;
  const requiredCollateralAmount = requiredCollateralValue / collateralPrice;
  
  if (!hasEnoughBalanceForLending(collateralAmount, requiredCollateralAmount)) {
    return {
      valid: false,
      message: `Colateral insuficiente. Necessário: ${formatDecimal(requiredCollateralAmount)} ${collateralAsset} (LTV de ${FIXED_LTV_RATIO * 100}%)`,
      requiredCollateral: requiredCollateralAmount
    };
  }
  
  console.log("✅ [VALIDATION] Borrowing operation valid");
  return { valid: true };
};

export const validateRepaymentOperation = (
  positionId: string,
  amount: number,
  borrowingPositions: BorrowingPosition[],
  userAssets: Asset[]
): { valid: boolean; message?: string; position?: BorrowingPosition } => {
  console.log("🔍 [VALIDATION] Validating repayment operation:", { positionId, amount: formatDecimal(amount) });
  
  const position = borrowingPositions.find(p => p.id === positionId);
  if (!position) {
    return { valid: false, message: "Posição de empréstimo não encontrada" };
  }
  
  const totalDebt = position.amount + position.interest;
  if (amount > totalDebt + 1e-6) { // Use higher tolerance for debt comparison
    return {
      valid: false,
      message: `Valor de pagamento excede a dívida total de ${formatDecimal(totalDebt)} ${position.asset}`
    };
  }
  
  // Check if user has enough asset to repay using enhanced tolerance for lending
  const userAsset = userAssets.find(a => a.symbol === position.asset);
  if (!userAsset || !hasEnoughBalanceForLending(userAsset.amount, amount)) {
    console.log("❌ [VALIDATION] Insufficient balance for repayment:", {
      userBalance: formatDecimal(userAsset?.amount || 0),
      requiredAmount: formatDecimal(amount),
      asset: position.asset,
      hasEnough: hasEnoughBalanceForLending(userAsset?.amount || 0, amount),
      difference: formatDecimal((userAsset?.amount || 0) - amount)
    });
    return {
      valid: false,
      message: `Saldo insuficiente. Você tem ${formatDecimal(userAsset?.amount || 0)} ${position.asset}, mas precisa de ${formatDecimal(amount)}`,
      position
    };
  }
  
  console.log("✅ [VALIDATION] Repayment operation valid");
  return { valid: true, position };
};

export const validateWithdrawalOperation = (
  positionId: string,
  amount: number,
  lendingPositions: LendingPosition[]
): { valid: boolean; message?: string; position?: LendingPosition } => {
  console.log("🔍 [VALIDATION] Validating withdrawal operation:", { positionId, amount });
  
  const position = lendingPositions.find(p => p.id === positionId);
  if (!position) {
    return { valid: false, message: "Posição de empréstimo não encontrada" };
  }
  
  const totalAvailable = position.amount + position.interest;
  if (amount > totalAvailable + 1e-6) { // Use higher tolerance for withdrawal comparison
    return {
      valid: false,
      message: `Valor de resgate excede o disponível de ${formatDecimal(totalAvailable)} ${position.asset}`,
      position
    };
  }
  
  console.log("✅ [VALIDATION] Withdrawal operation valid");
  return { valid: true, position };
};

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
