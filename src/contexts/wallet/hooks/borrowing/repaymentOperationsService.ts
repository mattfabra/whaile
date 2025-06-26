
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
      
      // Deduct the repayment amount from user's wallet
      borrowingWalletService.deductRepayment(position.asset, amount);
      
      // Handle full vs partial repayment
      if (result.removedPosition && position.collateral) {
        console.log("🔓 [REPAY] Full repayment - unlocking collateral");
        
        // Unlock collateral using the management service
        const unlockedCollateral = collateralManagementService.unlockCollateral(id);
        
        if (unlockedCollateral) {
          // Return collateral to wallet
          borrowingWalletService.returnCollateral(
            unlockedCollateral.asset, 
            unlockedCollateral.amount
          );
          
          console.log("✅ [REPAY] Collateral unlocked and returned:", unlockedCollateral);
        } else {
          console.warn("⚠️ [REPAY] No locked collateral found in management service");
          
          // Fallback to position data
          borrowingWalletService.returnCollateral(
            position.collateral.asset, 
            position.collateral.amount
          );
        }
        
        // 🔧 BUG FIX: Remove the TOTAL debt (principal + interest) from wallet, not just principal
        console.log("🗑️ [REPAY] Removing total debt from wallet:", {
          asset: position.asset,
          totalDebtAmount: formatDecimal(totalDebt),
          previousPrincipalOnly: formatDecimal(position.amount)
        });
        
        borrowingWalletService.removeBorrowedAsset(position.asset, totalDebt);
        
        setBorrowingPositions(prev => {
          const updated = prev.filter(p => p.id !== id);
          console.log("🗑️ [REPAY] Position removed, remaining:", updated.length);
          return updated;
        });
        
        toast({
          title: "Empréstimo quitado com sucesso!",
          description: `Você repagou completamente seu empréstimo de ${position.asset} e recuperou seu colateral de ${formatDecimal(position.collateral.amount)} ${position.collateral.asset}. O colateral foi desbloqueado e está novamente disponível na sua carteira.`,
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
