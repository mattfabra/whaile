
import { BorrowingPosition, Asset } from "@/types/wallet";
import { repayBorrowingPosition } from "@/services/crypto/lending/lendingService";
import { useToast } from "@/hooks/use-toast";
import { borrowingWalletService } from "./borrowingWalletService";
import { borrowingCalculations } from "./borrowingCalculations";
import { collateralManagementService } from "./collateralManagementService";
import { formatDecimal } from "@/lib/utils";
import { validateRepaymentBalance } from "@/utils/financialValidation";

export const useRepaymentOperationsService = () => {
  const { toast } = useToast();

  // Helper function to get available balance for an asset
  const getAvailableBalance = (asset: string, balance: number, assets: Asset[]): number => {
    if (asset === "USDT") {
      // For USDT, sum balance + USDT assets (minus locked collateral)
      const usdtAsset = assets.find(a => a.symbol === "USDT");
      const usdtAmount = usdtAsset ? usdtAsset.amount : 0;
      return balance + usdtAmount;
    } else {
      // For other assets, get the amount from assets array
      const assetData = assets.find(a => a.symbol === asset);
      return assetData ? assetData.amount : 0;
    }
  };

  const repayBorrowing = async (
    id: string, 
    amount: number,
    borrowingPositions: BorrowingPosition[],
    setBorrowingPositions: React.Dispatch<React.SetStateAction<BorrowingPosition[]>>,
    balance: number,
    assets: Asset[]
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
      const availableBalance = getAvailableBalance(position.asset, balance, assets);
      
      console.log("💳 [REPAY] Debt details:", {
        asset: position.asset,
        principal: formatDecimal(position.amount),
        interest: formatDecimal(position.interest),
        totalDebt: formatDecimal(totalDebt),
        availableBalance: formatDecimal(availableBalance),
        repaymentAmount: formatDecimal(amount),
        isFullRepayment: amount >= totalDebt - 1e-5 // Using tolerance for comparison
      });
      
      // Enhanced repayment validation with correct parameter order
      const validation = validateRepaymentBalance(availableBalance, totalDebt, position.asset, "repayment_service");
      
      if (!validation.isValid) {
        console.error("❌ [REPAY] Repayment validation failed:", validation);
        toast({
          title: "Saldo insuficiente",
          description: validation.message || "Não foi possível processar o pagamento.",
          variant: "destructive"
        });
        return false;
      }
      
      // Use the validated amount
      const finalAmount = validation.adjustedAmount;
      const isFullRepayment = finalAmount >= totalDebt - 1e-5;
      
      console.log("🎯 [REPAY] Final repayment details:", {
        originalAmount: formatDecimal(amount),
        finalAmount: formatDecimal(finalAmount),
        isFullRepayment,
        withinTolerance: validation.withinTolerance
      });
      
      const result = repayBorrowingPosition(id, finalAmount);
      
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
      borrowingWalletService.deductRepayment(position.asset, finalAmount);
      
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
        
        // Remove the originally borrowed amount from wallet
        borrowingWalletService.removeBorrowedAsset(position.asset, position.amount);
        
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
          description: `Você repagou ${formatDecimal(finalAmount)} ${position.asset} do seu empréstimo. O colateral permanece bloqueado como garantia.`,
        });
      }
      
      // Show tolerance message if applicable
      if (validation.message && validation.withinTolerance) {
        toast({
          title: "Pagamento processado",
          description: validation.message,
          variant: "default"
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
