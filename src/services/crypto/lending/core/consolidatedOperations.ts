import { v4 as uuidv4 } from 'uuid';
import { LendingPosition, BorrowingPosition, Asset } from "@/types/wallet";
import { 
  loadLendingPositions,
  saveLendingPositions,
  loadBorrowingPositions,
  saveBorrowingPositions
} from "../storage";
import { getTokenLiquidity, calculateAccumulatedInterest } from "../calculations";
import { validateFinancialBalance, validateRepaymentBalance, FINANCIAL_TOLERANCE, formatDecimal } from "@/utils/financialValidation";
import { SystemIntegrityChecker } from "../validation/systemIntegrity";
import { OperationRollback } from "./operationRollback";

export interface OperationResult {
  success: boolean;
  message?: string;
  data?: any;
  integrityReport?: any;
  rollbackId?: string;
}

export class ConsolidatedLendingOperations {
  
  // Enhanced lending position creation with rollback and integrity checks
  static createLendingPosition(
    asset: string, 
    amount: number, 
    apy: number,
    userAssets: Asset[],
    userBalance: number
  ): OperationResult {
    console.log("🏦 [CONSOLIDATED] Creating lending position with enhanced validation:", { asset, amount, apy });
    
    // Create rollback snapshot
    const rollbackId = OperationRollback.createSnapshot('lending_creation', userAssets, userBalance);
    
    try {
      // Pre-operation integrity check
      const currentPositions = loadLendingPositions();
      const borrowingPositions = loadBorrowingPositions();
      
      const preCheck = SystemIntegrityChecker.performFullCheck(
        userAssets, currentPositions, borrowingPositions, userBalance
      );
      
      if (!preCheck.healthy) {
        console.error("❌ [CONSOLIDATED] Pre-operation integrity check failed:", preCheck.criticalIssues);
        return {
          success: false,
          message: `Sistema em estado inconsistente: ${preCheck.criticalIssues.join(', ')}`,
          integrityReport: preCheck,
          rollbackId
        };
      }
      
      // Enhanced balance validation
      const userAsset = userAssets.find(a => a.symbol.toUpperCase() === asset.toUpperCase());
      let availableBalance = 0;
      
      if (asset.toUpperCase() === 'USDT') {
        const usdtAsset = userAssets.find(a => a.symbol.toUpperCase() === 'USDT');
        availableBalance = userBalance + (usdtAsset?.amount || 0);
      } else {
        availableBalance = userAsset?.amount || 0;
      }
      
      const balanceValidation = validateFinancialBalance(
        availableBalance, 
        amount, 
        `lending_creation_${asset}`
      );
      
      if (!balanceValidation.isValid) {
        OperationRollback.removeSnapshot(rollbackId);
        return {
          success: false,
          message: `Saldo insuficiente. Disponível: ${balanceValidation.details.available} ${asset}, Necessário: ${balanceValidation.details.required} ${asset}`,
          rollbackId
        };
      }
      
      // Create the position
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
      
      // Post-operation integrity check
      const postCheck = SystemIntegrityChecker.performFullCheck(
        userAssets, updatedPositions, borrowingPositions, userBalance
      );
      
      if (!postCheck.healthy) {
        console.warn("⚠️ [CONSOLIDATED] Post-operation integrity issues detected");
      }
      
      // Trigger portfolio update
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { source: 'consolidated-lending-created', positionId: newPosition.id, rollbackId }
      }));
      
      // Remove rollback snapshot on success
      OperationRollback.removeSnapshot(rollbackId);
      
      console.log("✅ [CONSOLIDATED] Lending position created successfully:", newPosition.id);
      
      return {
        success: true,
        message: `Posição de empréstimo criada: ${formatDecimal(amount)} ${asset}`,
        data: newPosition,
        integrityReport: postCheck
      };
      
    } catch (error) {
      console.error("❌ [CONSOLIDATED] Error creating lending position:", error);
      return {
        success: false,
        message: `Erro ao criar posição: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        rollbackId
      };
    }
  }
  
  // Enhanced lending withdrawal with rollback and precision handling
  static withdrawLending(
    positionId: string, 
    withdrawAmount: number,
    userAssets: Asset[],
    userBalance: number
  ): OperationResult {
    console.log("🏦 [CONSOLIDATED] Processing lending withdrawal with enhanced validation:", { positionId, withdrawAmount });
    
    // Create rollback snapshot
    const rollbackId = OperationRollback.createSnapshot('lending_withdrawal', userAssets, userBalance);
    
    try {
      const positions = loadLendingPositions();
      const borrowingPositions = loadBorrowingPositions();
      const position = positions.find(p => p.id === positionId);
      
      if (!position) {
        OperationRollback.removeSnapshot(rollbackId);
        return {
          success: false,
          message: "Posição de empréstimo não encontrada",
          rollbackId
        };
      }
      
      // Calculate total available with precision
      const currentInterest = calculateAccumulatedInterest(position);
      const totalAvailable = position.amount + currentInterest;
      
      console.log("💰 [CONSOLIDATED] Enhanced position analysis:", {
        principal: formatDecimal(position.amount),
        currentInterest: formatDecimal(currentInterest),
        totalAvailable: formatDecimal(totalAvailable),
        requestedAmount: formatDecimal(withdrawAmount),
        tolerance: FINANCIAL_TOLERANCE
      });
      
      // Enhanced withdrawal validation
      const withdrawalValidation = validateFinancialBalance(totalAvailable, withdrawAmount, `withdrawal_${positionId}`);
      
      if (!withdrawalValidation.isValid) {
        OperationRollback.removeSnapshot(rollbackId);
        return {
          success: false,
          message: `Valor de retirada excede o disponível. Máximo: ${formatDecimal(totalAvailable)} ${position.asset}`,
          rollbackId
        };
      }
      
      // Use adjusted amount for micro-precision cases
      const finalWithdrawAmount = withdrawalValidation.adjustedAmount;
      
      // Enhanced liquidity check
      const poolLiquidity = getTokenLiquidity(position.asset);
      const liquidityThreshold = poolLiquidity * 0.95; // 95% threshold
      
      if (finalWithdrawAmount > liquidityThreshold) {
        OperationRollback.removeSnapshot(rollbackId);
        return {
          success: false,
          message: `Liquidez insuficiente no pool. Disponível: ${formatDecimal(liquidityThreshold)} ${position.asset}`,
          rollbackId
        };
      }
      
      // Process withdrawal with precision handling
      let updatedPositions: LendingPosition[];
      let isFullWithdrawal = false;
      
      if (finalWithdrawAmount >= totalAvailable - FINANCIAL_TOLERANCE) {
        // Full withdrawal - remove position
        updatedPositions = positions.filter(p => p.id !== positionId);
        isFullWithdrawal = true;
        console.log("🏦 [CONSOLIDATED] Full withdrawal - position removed");
      } else {
        // Partial withdrawal - update position
        const remainingAmount = totalAvailable - finalWithdrawAmount;
        const updatedPosition = {
          ...position,
          amount: remainingAmount,
          interest: 0 // Reset interest after partial withdrawal
        };
        
        updatedPositions = positions.map(p => p.id === positionId ? updatedPosition : p);
        console.log("🏦 [CONSOLIDATED] Partial withdrawal - position updated");
      }
      
      saveLendingPositions(updatedPositions);
      
      // Post-operation integrity check
      const postCheck = SystemIntegrityChecker.performFullCheck(
        userAssets, updatedPositions, borrowingPositions, userBalance
      );
      
      // Trigger portfolio update
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { 
          source: 'consolidated-lending-withdrawal',
          positionId,
          amount: finalWithdrawAmount,
          isFullWithdrawal,
          rollbackId
        }
      }));
      
      // Remove rollback snapshot on success
      OperationRollback.removeSnapshot(rollbackId);
      
      const message = isFullWithdrawal 
        ? `Retirada completa realizada: ${formatDecimal(finalWithdrawAmount)} ${position.asset}`
        : `Retirada parcial realizada: ${formatDecimal(finalWithdrawAmount)} ${position.asset}`;
      
      if (withdrawalValidation.message) {
        console.log(`🔧 [CONSOLIDATED] ${withdrawalValidation.message}`);
      }
      
      return {
        success: true,
        message: withdrawalValidation.message ? `${message} (${withdrawalValidation.message})` : message,
        data: { 
          withdrawnAmount: finalWithdrawAmount, 
          isFullWithdrawal,
          remainingPosition: isFullWithdrawal ? null : updatedPositions.find(p => p.id === positionId)
        },
        integrityReport: postCheck
      };
      
    } catch (error) {
      console.error("❌ [CONSOLIDATED] Error in lending withdrawal:", error);
      return {
        success: false,
        message: `Erro na retirada: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        rollbackId
      };
    }
  }
  
  // Enhanced borrowing repayment with rollback and micro-precision handling
  static repayBorrowing(
    positionId: string,
    repayAmount: number,
    userAssets: Asset[],
    userBalance: number
  ): OperationResult {
    console.log("🏦 [CONSOLIDATED] Processing borrowing repayment with enhanced validation:", { positionId, repayAmount });
    
    // Create rollback snapshot
    const rollbackId = OperationRollback.createSnapshot('borrowing_repayment', userAssets, userBalance);
    
    try {
      const lendingPositions = loadLendingPositions();
      const borrowingPositions = loadBorrowingPositions();
      const position = borrowingPositions.find(p => p.id === positionId);
      
      if (!position) {
        OperationRollback.removeSnapshot(rollbackId);
        return {
          success: false,
          message: "Posição de empréstimo não encontrada",
          rollbackId
        };
      }
      
      const totalDebt = position.amount + (position.interest || 0);
      
      // Enhanced repayment validation with micro-precision handling
      const repaymentValidation = validateRepaymentBalance(
        userBalance, // Assuming USDT repayment
        repayAmount,
        position.asset,
        `consolidated_repayment_${positionId}`
      );
      
      if (!repaymentValidation.isValid) {
        OperationRollback.removeSnapshot(rollbackId);
        return {
          success: false,
          message: repaymentValidation.message || "Saldo insuficiente para pagamento",
          rollbackId
        };
      }
      
      // Use adjusted amount for micro-precision cases
      const finalRepayAmount = repaymentValidation.adjustedAmount;
      const isFullRepayment = finalRepayAmount >= totalDebt - FINANCIAL_TOLERANCE;
      
      let updatedBorrowingPositions: BorrowingPosition[];
      
      if (isFullRepayment) {
        // Full repayment - remove position
        updatedBorrowingPositions = borrowingPositions.filter(p => p.id !== positionId);
        console.log("🏦 [CONSOLIDATED] Full repayment - position removed");
      } else {
        // Partial repayment - update position
        const remainingDebt = totalDebt - finalRepayAmount;
        const updatedPosition = {
          ...position,
          amount: remainingDebt,
          interest: 0 // Reset interest after partial repayment
        };
        
        updatedBorrowingPositions = borrowingPositions.map(p => p.id === positionId ? updatedPosition : p);
        console.log("🏦 [CONSOLIDATED] Partial repayment - position updated");
      }
      
      saveBorrowingPositions(updatedBorrowingPositions);
      
      // Post-operation integrity check
      const postCheck = SystemIntegrityChecker.performFullCheck(
        userAssets, lendingPositions, updatedBorrowingPositions, userBalance
      );
      
      // Trigger portfolio update
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { 
          source: 'consolidated-borrowing-repayment',
          positionId,
          amount: finalRepayAmount,
          isFullRepayment,
          rollbackId
        }
      }));
      
      // Remove rollback snapshot on success
      OperationRollback.removeSnapshot(rollbackId);
      
      const message = isFullRepayment 
        ? `Empréstimo quitado completamente: ${formatDecimal(finalRepayAmount)} ${position.asset}`
        : `Pagamento parcial realizado: ${formatDecimal(finalRepayAmount)} ${position.asset}`;
      
      return {
        success: true,
        message: repaymentValidation.message ? `${message} (${repaymentValidation.message})` : message,
        data: { 
          repaidAmount: finalRepayAmount, 
          isFullRepayment,
          collateralReleased: isFullRepayment ? position.collateral : null
        },
        integrityReport: postCheck
      };
      
    } catch (error) {
      console.error("❌ [CONSOLIDATED] Error in borrowing repayment:", error);
      return {
        success: false,
        message: `Erro no pagamento: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        rollbackId
      };
    }
  }
  
  // System health check and cleanup
  static performSystemCheck(
    userAssets: Asset[],
    userBalance: number,
    prices: { symbol: string; price: number }[] = []
  ): OperationResult {
    console.log("🔍 [CONSOLIDATED] Performing comprehensive system check...");
    
    const lendingPositions = loadLendingPositions();
    const borrowingPositions = loadBorrowingPositions();
    
    const integrityReport = SystemIntegrityChecker.performFullCheck(
      userAssets, lendingPositions, borrowingPositions, userBalance, prices
    );
    
    const message = integrityReport.healthy 
      ? "✅ Sistema íntegro - Nenhum problema detectado"
      : `⚠️ ${integrityReport.criticalIssues.length} problemas críticos, ${integrityReport.warnings.length} avisos`;
    
    return {
      success: integrityReport.healthy,
      message,
      data: integrityReport,
      integrityReport
    };
  }
  
  // Automatic system cleanup
  static cleanupSystem(
    userAssets: Asset[],
    userBalance: number
  ): OperationResult {
    console.log("🧹 [CONSOLIDATED] Starting system cleanup...");
    
    const lendingPositions = loadLendingPositions();
    const borrowingPositions = loadBorrowingPositions();
    
    const cleanupResult = SystemIntegrityChecker.cleanupSystem(
      userAssets, lendingPositions, borrowingPositions
    );
    
    // Save cleaned positions
    saveLendingPositions(cleanupResult.cleanedLending);
    saveBorrowingPositions(cleanupResult.cleanedBorrowing);
    
    // Trigger portfolio update
    window.dispatchEvent(new CustomEvent('portfolio-updated', {
      detail: { source: 'consolidated-system-cleanup' }
    }));
    
    return {
      success: true,
      message: `Limpeza concluída: ${cleanupResult.cleanupLog.length} ações realizadas`,
      data: cleanupResult
    };
  }
  
  /**
   * Rollback a failed operation
   */
  static rollbackOperation(
    rollbackId: string,
    setAssets: (assets: Asset[]) => void,
    setBalance: (balance: number) => void
  ): OperationResult {
    console.log("🔄 [CONSOLIDATED] Attempting rollback:", rollbackId);
    
    const success = OperationRollback.rollbackToSnapshot(rollbackId, setAssets, setBalance);
    
    return {
      success,
      message: success 
        ? `Operação revertida com sucesso (${rollbackId})`
        : `Falha ao reverter operação (${rollbackId})`
    };
  }
}
