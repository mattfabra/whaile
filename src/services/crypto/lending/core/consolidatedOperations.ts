
import { v4 as uuidv4 } from 'uuid';
import { LendingPosition, BorrowingPosition, Asset } from "@/types/wallet";
import { 
  loadLendingPositions,
  saveLendingPositions,
  loadBorrowingPositions,
  saveBorrowingPositions
} from "../storage";
import { getTokenLiquidity, calculateAccumulatedInterest } from "../calculations";
import { validateFinancialBalance, validateRepaymentBalance, FINANCIAL_TOLERANCE } from "@/utils/financialValidation";
import { SystemIntegrityChecker } from "../validation/systemIntegrity";
import { formatDecimal } from "@/lib/utils";

export interface OperationResult {
  success: boolean;
  message?: string;
  data?: any;
  integrityReport?: any;
}

export class ConsolidatedLendingOperations {
  
  // Unified lending position creation with full validation
  static createLendingPosition(
    asset: string, 
    amount: number, 
    apy: number,
    userAssets: Asset[],
    userBalance: number
  ): OperationResult {
    console.log("🏦 [CONSOLIDATED] Creating lending position:", { asset, amount, apy });
    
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
          integrityReport: preCheck
        };
      }
      
      // Validate user has sufficient balance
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
        return {
          success: false,
          message: `Saldo insuficiente. Disponível: ${balanceValidation.details.available} ${asset}, Necessário: ${balanceValidation.details.required} ${asset}`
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
      
      // Trigger portfolio update
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { source: 'consolidated-lending-created', positionId: newPosition.id }
      }));
      
      console.log("✅ [CONSOLIDATED] Lending position created successfully:", newPosition.id);
      
      return {
        success: true,
        message: `Posição de empréstimo criada: ${formatDecimal(amount)} ${asset}`,
        data: newPosition
      };
      
    } catch (error) {
      console.error("❌ [CONSOLIDATED] Error creating lending position:", error);
      return {
        success: false,
        message: `Erro ao criar posição: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }
  
  // Unified lending withdrawal with enhanced validation
  static withdrawLending(
    positionId: string, 
    withdrawAmount: number,
    userAssets: Asset[],
    userBalance: number
  ): OperationResult {
    console.log("🏦 [CONSOLIDATED] Processing lending withdrawal:", { positionId, withdrawAmount });
    
    try {
      const positions = loadLendingPositions();
      const borrowingPositions = loadBorrowingPositions();
      const position = positions.find(p => p.id === positionId);
      
      if (!position) {
        return {
          success: false,
          message: "Posição de empréstimo não encontrada"
        };
      }
      
      // Calculate total available (principal + current interest)
      const currentInterest = calculateAccumulatedInterest(position);
      const totalAvailable = position.amount + currentInterest;
      
      console.log("💰 [CONSOLIDATED] Position details:", {
        principal: formatDecimal(position.amount),
        currentInterest: formatDecimal(currentInterest),
        totalAvailable: formatDecimal(totalAvailable),
        requestedAmount: formatDecimal(withdrawAmount)
      });
      
      // Validate withdrawal amount
      if (withdrawAmount > totalAvailable + FINANCIAL_TOLERANCE) {
        return {
          success: false,
          message: `Valor de retirada excede o disponível. Máximo: ${formatDecimal(totalAvailable)} ${position.asset}`
        };
      }
      
      // Enhanced liquidity check
      const poolLiquidity = getTokenLiquidity(position.asset);
      const liquidityThreshold = poolLiquidity * 0.9; // 90% threshold
      
      if (withdrawAmount > liquidityThreshold) {
        return {
          success: false,
          message: `Liquidez insuficiente no pool. Disponível: ${formatDecimal(liquidityThreshold)} ${position.asset}`
        };
      }
      
      // Process withdrawal
      let updatedPositions: LendingPosition[];
      let isFullWithdrawal = false;
      
      if (withdrawAmount >= totalAvailable - FINANCIAL_TOLERANCE) {
        // Full withdrawal - remove position
        updatedPositions = positions.filter(p => p.id !== positionId);
        isFullWithdrawal = true;
        console.log("🏦 [CONSOLIDATED] Full withdrawal - position removed");
      } else {
        // Partial withdrawal - update position
        const remainingAmount = totalAvailable - withdrawAmount;
        const updatedPosition = {
          ...position,
          amount: remainingAmount,
          interest: 0 // Reset interest after partial withdrawal
        };
        
        updatedPositions = positions.map(p => p.id === positionId ? updatedPosition : p);
        console.log("🏦 [CONSOLIDATED] Partial withdrawal - position updated");
      }
      
      saveLendingPositions(updatedPositions);
      
      // Trigger portfolio update
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { 
          source: 'consolidated-lending-withdrawal',
          positionId,
          amount: withdrawAmount,
          isFullWithdrawal
        }
      }));
      
      // Post-operation integrity check
      const postCheck = SystemIntegrityChecker.performFullCheck(
        userAssets, updatedPositions, borrowingPositions, userBalance
      );
      
      if (!postCheck.healthy) {
        console.warn("⚠️ [CONSOLIDATED] Post-operation integrity issues:", postCheck.warnings);
      }
      
      return {
        success: true,
        message: isFullWithdrawal 
          ? `Retirada completa realizada: ${formatDecimal(withdrawAmount)} ${position.asset}`
          : `Retirada parcial realizada: ${formatDecimal(withdrawAmount)} ${position.asset}`,
        data: { 
          withdrawnAmount: withdrawAmount, 
          isFullWithdrawal,
          remainingPosition: isFullWithdrawal ? null : updatedPositions.find(p => p.id === positionId)
        },
        integrityReport: postCheck
      };
      
    } catch (error) {
      console.error("❌ [CONSOLIDATED] Error in lending withdrawal:", error);
      return {
        success: false,
        message: `Erro na retirada: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }
  
  // Unified borrowing repayment with micro-precision handling
  static repayBorrowing(
    positionId: string,
    repayAmount: number,
    userAssets: Asset[],
    userBalance: number
  ): OperationResult {
    console.log("🏦 [CONSOLIDATED] Processing borrowing repayment:", { positionId, repayAmount });
    
    try {
      const lendingPositions = loadLendingPositions();
      const borrowingPositions = loadBorrowingPositions();
      const position = borrowingPositions.find(p => p.id === positionId);
      
      if (!position) {
        return {
          success: false,
          message: "Posição de empréstimo não encontrada"
        };
      }
      
      const totalDebt = position.amount + (position.interest || 0);
      
      // Enhanced repayment validation
      const repaymentValidation = validateRepaymentBalance(
        userBalance, // Assuming USDT repayment for now
        repayAmount,
        position.asset,
        `consolidated_repayment_${positionId}`
      );
      
      if (!repaymentValidation.isValid) {
        return {
          success: false,
          message: repaymentValidation.message || "Saldo insuficiente para pagamento"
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
      
      // Trigger portfolio update
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { 
          source: 'consolidated-borrowing-repayment',
          positionId,
          amount: finalRepayAmount,
          isFullRepayment
        }
      }));
      
      return {
        success: true,
        message: isFullRepayment 
          ? `Empréstimo quitado completamente: ${formatDecimal(finalRepayAmount)} ${position.asset}`
          : `Pagamento parcial realizado: ${formatDecimal(finalRepayAmount)} ${position.asset}`,
        data: { 
          repaidAmount: finalRepayAmount, 
          isFullRepayment,
          collateralReleased: isFullRepayment ? position.collateral : null
        }
      };
      
    } catch (error) {
      console.error("❌ [CONSOLIDATED] Error in borrowing repayment:", error);
      return {
        success: false,
        message: `Erro no pagamento: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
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
}
