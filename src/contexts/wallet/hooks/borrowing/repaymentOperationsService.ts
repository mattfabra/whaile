
import { BorrowingPosition } from "@/types/wallet";
import { repayBorrowingPosition } from "@/services/crypto/lending/lendingService";
import { useToast } from "@/hooks/use-toast";
import { borrowingWalletService } from "./borrowingWalletService";
import { borrowingCalculations } from "./borrowingCalculations";
import { collateralManagementService } from "./collateralManagementService";
import { hasEnoughBalance, formatDecimal } from "@/lib/utils";

export const useRepaymentOperationsService = () => {
  const { toast } = useToast();

  const repayBorrowing = async (
    id: string, 
    amount: number,
    borrowingPositions: BorrowingPosition[],
    setBorrowingPositions: React.Dispatch<React.SetStateAction<BorrowingPosition[]>>
  ): Promise<boolean> => {
    try {
      console.log("🏦 [REPAY] Starting repayment:", { id, amount: formatDecimal(amount) });
      
      const position = borrowingPositions.find(p => p.id === id);
      
      if (!position) {
        console.error("❌ [REPAY] Position not found:", id);
        toast({
          title: "Posição não encontrada",
          description: "Não foi possível encontrar sua posição de empréstimo.",
          variant: "destructive"
        });
        return false;
      }
      
      const totalDebt = borrowingCalculations.calculateTotalDebt(position.amount, position.interest);
      const isFullRepayment = hasEnoughBalance(amount, totalDebt);
      
      console.log("💳 [REPAY] Debt details:", {
        principal: formatDecimal(position.amount),
        interest: formatDecimal(position.interest),
        totalDebt: formatDecimal(totalDebt),
        repaymentAmount: formatDecimal(amount),
        isFullRepayment,
        balanceCheck: hasEnoughBalance(amount, totalDebt)
      });
      
      // For full repayment, ensure the amount covers the total debt with tolerance
      if (isFullRepayment) {
        amount = totalDebt;
        console.log("🎯 [REPAY] Adjusted to full repayment:", formatDecimal(amount));
      }
      
      const result = repayBorrowingPosition(id, amount);
      
      if (!result.success) {
        console.error("❌ [REPAY] Repayment failed:", result);
        toast({
          title: "Erro ao repagar",
          description: "Não foi possível processar seu pagamento.",
          variant: "destructive"
        });
        return false;
      }
      
      console.log("💸 [REPAY] Step 1: Deducting repayment from wallet");
      // Step 1: Deduct the repayment amount from user's wallet
      borrowingWalletService.deductRepayment(position.asset, amount);
      
      // Handle full vs partial repayment
      if (result.removedPosition && position.collateral) {
        console.log("🔓 [REPAY] Full repayment detected - processing collateral unlock and asset removal");
        
        // Step 2: Unlock collateral using the management service
        const unlockedCollateral = collateralManagementService.unlockCollateral(id);
        
        if (unlockedCollateral) {
          console.log("🔓 [REPAY] Step 2a: Returning unlocked collateral to wallet");
          // Return collateral to wallet
          borrowingWalletService.returnCollateral(
            unlockedCollateral.asset, 
            unlockedCollateral.amount
          );
          
          console.log("✅ [REPAY] Collateral unlocked and returned:", unlockedCollateral);
        } else {
          console.warn("⚠️ [REPAY] No locked collateral found in management service, using position data");
          
          // Fallback to position data
          borrowingWalletService.returnCollateral(
            position.collateral.asset, 
            position.collateral.amount
          );
        }
        
        // Step 3: 🔧 CRITICAL BUG FIX - Remove the TOTAL borrowed asset from wallet
        console.log("🗑️ [REPAY] Step 3: Removing total borrowed asset from wallet:", {
          asset: position.asset,
          totalDebtAmount: formatDecimal(totalDebt),
          previousPrincipalOnly: formatDecimal(position.amount),
          operation: 'REMOVE_BORROWED_ASSET'
        });
        
        // Wait a bit to ensure previous operations complete
        setTimeout(() => {
          borrowingWalletService.removeBorrowedAsset(position.asset, totalDebt);
          console.log("✅ [REPAY] Borrowed asset removal completed");
        }, 100);
        
        // Step 4: Update positions state
        setBorrowingPositions(prev => {
          const updated = prev.filter(p => p.id !== id);
          console.log("🗑️ [REPAY] Position removed from state, remaining positions:", updated.length);
          return updated;
        });
        
        toast({
          title: "Empréstimo quitado com sucesso!",
          description: `Você repagou completamente seu empréstimo de ${position.asset} e recuperou seu colateral de ${formatDecimal(position.collateral.amount)} ${position.collateral.asset}. O ativo emprestado foi removido da sua carteira.`,
        });
      } else if (result.newPosition) {
        setBorrowingPositions(prev => {
          const updated = prev.map(p => p.id === id ? result.newPosition! : p);
          console.log("📝 [REPAY] Position updated:", result.newPosition);
          return updated;
        });
        
        toast({
          title: "Pagamento parcial realizado",
          description: `Você repagou ${formatDecimal(amount)} ${position.asset} do seu empréstimo. O colateral permanece bloqueado como garantia.`,
        });
      }
      
      // Final step: Trigger portfolio update
      console.log("📊 [REPAY] Triggering portfolio update");
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { source: 'borrowing-repayment-complete', positionId: id, isFullRepayment }
      }));
      
      return result.success;
    } catch (error) {
      console.error("❌ [REPAY] Error:", error);
      toast({
        title: "Erro ao repagar",
        description: "Não foi possível processar seu pagamento.",
        variant: "destructive",
      });
      return false;
    }
  };

  return {
    repayBorrowing
  };
};
