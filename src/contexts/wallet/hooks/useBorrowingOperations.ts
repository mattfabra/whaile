
import { useState } from "react";
import { BorrowingPosition } from "@/types/wallet";
import { initialBorrowingPositions } from "../initialState";
import { 
  createBorrowingPosition as createBorrowingPositionService,
  repayBorrowingPosition
} from "@/services/crypto/lending/lendingService";
import { useToast } from "@/hooks/use-toast";
import { useBorrowingValidation } from "./borrowing/useBorrowingValidation";
import { borrowingWalletService } from "./borrowing/borrowingWalletService";
import { borrowingCalculations } from "./borrowing/borrowingCalculations";

export const useBorrowingOperations = () => {
  const [borrowingPositions, setBorrowingPositions] = useState<BorrowingPosition[]>(initialBorrowingPositions);
  const { toast } = useToast();
  const { validateCollateral, prices } = useBorrowingValidation();

  const createBorrowingPosition = async (
    asset: string, 
    amount: number, 
    apr: number,
    collateralAsset: string,
    collateralAmount: number
  ): Promise<boolean> => {
    try {
      console.log("🏦 [BORROWING] Starting borrowing operation:", { 
        asset, 
        amount, 
        apr, 
        collateralAsset, 
        collateralAmount 
      });
      
      // Validate collateral requirements
      const validation = validateCollateral(asset, amount, collateralAsset, collateralAmount);
      if (!validation.isValid) {
        return false;
      }
      
      // Calculate collateral value
      const collateralValue = borrowingCalculations.calculateCollateralValue(
        collateralAmount,
        collateralAsset,
        prices
      );
      
      console.log("🔒 [BORROWING] Step 1: Locking collateral...");
      
      // Lock collateral FIRST - this will remove it from available balance
      borrowingWalletService.lockCollateral(collateralAsset, collateralAmount);
      
      // Wait for collateral lock confirmation
      const collateralLocked = await new Promise((resolve) => {
        const timeout = setTimeout(() => {
          console.error("⏰ [BORROWING] Collateral lock timeout");
          resolve(false);
        }, 5000);
        
        const handleLockConfirm = (event: CustomEvent) => {
          clearTimeout(timeout);
          window.removeEventListener('collateral-lock-confirmed', handleLockConfirm as EventListener);
          
          const { success, error } = event.detail;
          console.log("🔒 [BORROWING] Collateral lock result:", { success, error });
          resolve(success);
        };
        
        window.addEventListener('collateral-lock-confirmed', handleLockConfirm as EventListener);
      });
      
      if (!collateralLocked) {
        console.error("❌ [BORROWING] Failed to lock collateral");
        toast({
          title: "Erro ao bloquear colateral",
          description: "Não foi possível bloquear o colateral. Verifique se você tem saldo suficiente.",
          variant: "destructive",
        });
        return false;
      }
      
      console.log("✅ [BORROWING] Step 2: Collateral successfully locked, creating position...");
      
      // Create borrowing position
      const newPosition = createBorrowingPositionService(
        asset, 
        amount, 
        apr, 
        collateralAsset, 
        collateralAmount, 
        collateralValue
      );
      
      console.log("✅ [BORROWING] Step 3: Position created:", newPosition.id);
      
      // Update positions list
      setBorrowingPositions(prev => {
        const updated = [newPosition, ...prev];
        console.log("📊 [BORROWING] Updated positions count:", updated.length);
        return updated;
      });
      
      console.log("💰 [BORROWING] Step 4: Adding borrowed asset to wallet...");
      
      // Add borrowed asset to wallet
      borrowingWalletService.addBorrowedAsset(asset, amount);
      
      toast({
        title: "Empréstimo tomado",
        description: `Você tomou emprestado ${amount} ${asset} com sucesso. O valor foi creditado na sua carteira. Seu colateral de ${collateralAmount} ${collateralAsset} foi bloqueado.`,
      });
      
      console.log("🎉 [BORROWING] Operation completed successfully!");
      return true;
    } catch (error) {
      console.error("❌ [BORROWING] Error creating borrowing position:", error);
      toast({
        title: "Erro ao tomar empréstimo",
        description: "Não foi possível processar seu pedido de empréstimo.",
        variant: "destructive",
      });
      return false;
    }
  };
  
  const repayBorrowing = async (id: string, amount: number): Promise<boolean> => {
    try {
      console.log("🏦 [REPAY] Starting repayment:", { id, amount });
      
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
      console.log("💳 [REPAY] Debt details:", {
        principal: position.amount,
        interest: position.interest,
        totalDebt: totalDebt,
        repaymentAmount: amount,
        isFullRepayment: amount >= totalDebt
      });
      
      // For full repayment, ensure the amount covers the total debt
      if (amount >= totalDebt) {
        amount = totalDebt;
        console.log("🎯 [REPAY] Adjusted to full repayment:", amount);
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
        // Return collateral
        borrowingWalletService.returnCollateral(
          position.collateral.asset, 
          position.collateral.amount
        );
        
        // Remove the originally borrowed amount from wallet
        borrowingWalletService.removeBorrowedAsset(position.asset, position.amount);
        
        setBorrowingPositions(prev => {
          const updated = prev.filter(p => p.id !== id);
          console.log("🗑️ [REPAY] Position removed, remaining:", updated.length);
          return updated;
        });
        
        toast({
          title: "Empréstimo quitado",
          description: `Você repagou completamente seu empréstimo de ${position.asset} e recuperou seu colateral de ${position.collateral.amount} ${position.collateral.asset}. A moeda emprestada foi removida da sua carteira.`,
        });
      } else if (result.newPosition) {
        setBorrowingPositions(prev => {
          const updated = prev.map(p => p.id === id ? result.newPosition! : p);
          console.log("📝 [REPAY] Position updated:", result.newPosition);
          return updated;
        });
        
        toast({
          title: "Pagamento parcial realizado",
          description: `Você repagou ${amount} ${position.asset} do seu empréstimo.`,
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
    borrowingPositions,
    setBorrowingPositions,
    createBorrowingPosition,
    repayBorrowing
  };
};
