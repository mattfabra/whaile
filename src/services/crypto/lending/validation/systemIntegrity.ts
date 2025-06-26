
import { Asset, LendingPosition, BorrowingPosition } from "@/types/wallet";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { FINANCIAL_TOLERANCE } from "@/utils/financialValidation";
import { formatDecimal } from "@/lib/utils";

export interface SystemIntegrityReport {
  healthy: boolean;
  criticalIssues: string[];
  warnings: string[];
  summary: {
    totalAssets: number;
    totalLending: number;
    totalBorrowing: number;
    totalCollateralLocked: number;
    activeLendingPositions: number;
    activeBorrowingPositions: number;
    orphanedPositions: number;
    balanceInconsistencies: number;
  };
  recommendations: string[];
}

export class SystemIntegrityChecker {
  static performFullCheck(
    assets: Asset[],
    lendingPositions: LendingPosition[],
    borrowingPositions: BorrowingPosition[],
    balance: number,
    prices: { symbol: string; price: number }[] = []
  ): SystemIntegrityReport {
    console.log("🔍 [INTEGRITY CHECK] Starting comprehensive system check...");
    
    const criticalIssues: string[] = [];
    const warnings: string[] = [];
    const recommendations: string[] = [];
    
    // 1. Check for negative balances - ENHANCED
    const negativeBalances = assets.filter(asset => asset.amount < -FINANCIAL_TOLERANCE);
    if (negativeBalances.length > 0) {
      criticalIssues.push(`Saldos negativos detectados: ${negativeBalances.map(a => `${a.symbol}: ${formatDecimal(a.amount)}`).join(', ')}`);
      recommendations.push("Execute limpeza automática para corrigir saldos negativos");
    }
    
    // 2. Check for orphaned lending positions - ENHANCED
    const orphanedLending = lendingPositions.filter(pos => {
      const correspondingAsset = assets.find(asset => 
        asset.symbol.toUpperCase() === pos.asset.toUpperCase()
      );
      // Consider orphaned if no asset exists or asset has insufficient balance
      return !correspondingAsset || (correspondingAsset.amount <= 0 && pos.amount > FINANCIAL_TOLERANCE);
    });
    
    if (orphanedLending.length > 0) {
      criticalIssues.push(`Posições de empréstimo órfãs detectadas: ${orphanedLending.length}`);
      orphanedLending.forEach(pos => {
        criticalIssues.push(`  - ${pos.asset}: ${formatDecimal(pos.amount)} (ID: ${pos.id.substring(0, 8)}...)`);
      });
      recommendations.push("Execute limpeza de posições órfãs imediatamente");
    }
    
    // 3. Check for orphaned borrowing positions
    const orphanedBorrowing = borrowingPositions.filter(pos => {
      if (!pos.collateral) return true;
      const hasCollateralAsset = assets.some(asset => 
        asset.symbol.toUpperCase() === pos.collateral.asset.toUpperCase()
      );
      return !hasCollateralAsset && pos.amount > FINANCIAL_TOLERANCE;
    });
    
    if (orphanedBorrowing.length > 0) {
      criticalIssues.push(`Posições de empréstimo órfãs (sem colateral): ${orphanedBorrowing.length}`);
    }
    
    // 4. Check collateral consistency
    const lockedCollateral = collateralManagementService.getAllLockedCollateral();
    const activePositionIds = borrowingPositions.map(p => p.id);
    const orphanedCollateral = lockedCollateral.filter(c => !activePositionIds.includes(c.positionId));
    
    if (orphanedCollateral.length > 0) {
      warnings.push(`Colateral órfão detectado: ${orphanedCollateral.length} posições`);
      recommendations.push("Execute limpeza de colateral órfão");
    }
    
    // 5. Check balance consistency for each asset
    let balanceInconsistencies = 0;
    assets.forEach(asset => {
      const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
      const availableAmount = asset.amount - lockedAmount;
      
      if (availableAmount < -FINANCIAL_TOLERANCE) {
        balanceInconsistencies++;
        criticalIssues.push(`Saldo inconsistente para ${asset.symbol}: Total=${formatDecimal(asset.amount)}, Bloqueado=${formatDecimal(lockedAmount)}, Disponível=${formatDecimal(availableAmount)}`);
      }
    });
    
    // 6. Check for precision issues in positions
    const precisionIssues = [...lendingPositions, ...borrowingPositions].filter(pos => {
      const hasMinusculeAmount = Math.abs(pos.amount) < FINANCIAL_TOLERANCE && pos.amount !== 0;
      const hasMinusculeInterest = Math.abs(pos.interest || 0) < FINANCIAL_TOLERANCE && (pos.interest || 0) !== 0;
      return hasMinusculeAmount || hasMinusculeInterest;
    });
    
    if (precisionIssues.length > 0) {
      warnings.push(`Problemas de precisão detectados em ${precisionIssues.length} posições`);
      recommendations.push("Execute limpeza de precisão para remover valores residuais");
    }
    
    // 7. Calculate totals
    const totalAssets = assets.reduce((sum, asset) => {
      const price = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase())?.price || 1;
      return sum + (Math.max(0, asset.amount) * price); // Only count positive amounts
    }, 0);
    
    const totalLending = lendingPositions.reduce((sum, pos) => sum + pos.amount + (pos.interest || 0), 0);
    const totalBorrowing = borrowingPositions.reduce((sum, pos) => sum + pos.amount + (pos.interest || 0), 0);
    const totalCollateralLocked = collateralManagementService.getTotalLockedValue(prices);
    
    // 8. Generate enhanced recommendations
    if (totalLending > totalAssets * 0.8) {
      recommendations.push("Alto percentual de ativos emprestados. Considere manter mais liquidez.");
    }
    
    if (totalBorrowing > totalCollateralLocked * 0.7) {
      recommendations.push("Razão empréstimo/colateral alta. Monitore risco de liquidação.");
    }
    
    if (lendingPositions.length > 10) {
      recommendations.push("Muitas posições de empréstimo ativas. Considere consolidar.");
    }
    
    // Add critical system state recommendations
    if (criticalIssues.length > 0) {
      recommendations.unshift("CRÍTICO: Execute limpeza completa do sistema antes de continuar operações");
    }
    
    const summary = {
      totalAssets,
      totalLending,
      totalBorrowing,
      totalCollateralLocked,
      activeLendingPositions: lendingPositions.length,
      activeBorrowingPositions: borrowingPositions.length,
      orphanedPositions: orphanedLending.length + orphanedBorrowing.length,
      balanceInconsistencies
    };
    
    const healthy = criticalIssues.length === 0;
    
    console.log("🔍 [INTEGRITY CHECK] Check completed:", {
      healthy,
      criticalIssues: criticalIssues.length,
      warnings: warnings.length,
      recommendations: recommendations.length,
      summary
    });
    
    return {
      healthy,
      criticalIssues,
      warnings,
      summary,
      recommendations
    };
  }
  
  static cleanupSystem(
    assets: Asset[],
    lendingPositions: LendingPosition[],
    borrowingPositions: BorrowingPosition[]
  ): {
    cleanedLending: LendingPosition[];
    cleanedBorrowing: BorrowingPosition[];
    cleanupLog: string[];
  } {
    const cleanupLog: string[] = [];
    
    // Clean lending positions with minuscule amounts OR orphaned positions
    const cleanedLending = lendingPositions.filter(pos => {
      const totalAmount = pos.amount + (pos.interest || 0);
      
      // Remove if amount is too small
      if (Math.abs(totalAmount) < FINANCIAL_TOLERANCE) {
        cleanupLog.push(`Removida posição de lending residual: ${pos.asset} ${formatDecimal(totalAmount)}`);
        return false;
      }
      
      // Remove if orphaned (no corresponding asset with positive balance)
      const correspondingAsset = assets.find(asset => 
        asset.symbol.toUpperCase() === pos.asset.toUpperCase()
      );
      
      if (!correspondingAsset || correspondingAsset.amount <= 0) {
        cleanupLog.push(`Removida posição de lending órfã: ${pos.asset} ${formatDecimal(totalAmount)} (sem ativo correspondente)`);
        return false;
      }
      
      return true;
    });
    
    // Clean borrowing positions with minuscule amounts
    const cleanedBorrowing = borrowingPositions.filter(pos => {
      const totalAmount = pos.amount + (pos.interest || 0);
      if (Math.abs(totalAmount) < FINANCIAL_TOLERANCE) {
        cleanupLog.push(`Removida posição de borrowing residual: ${pos.asset} ${formatDecimal(totalAmount)}`);
        // Also unlock any associated collateral
        collateralManagementService.unlockCollateral(pos.id);
        return false;
      }
      return true;
    });
    
    // Cleanup orphaned collateral
    const activePositionIds = cleanedBorrowing.map(p => p.id);
    collateralManagementService.cleanupOrphanedCollateral(activePositionIds);
    
    console.log("🧹 [CLEANUP] System cleanup completed:", {
      lendingRemoved: lendingPositions.length - cleanedLending.length,
      borrowingRemoved: borrowingPositions.length - cleanedBorrowing.length,
      orphanedLendingRemoved: lendingPositions.length - cleanedLending.length,
      cleanupActions: cleanupLog.length
    });
    
    return {
      cleanedLending,
      cleanedBorrowing,
      cleanupLog
    };
  }
}
