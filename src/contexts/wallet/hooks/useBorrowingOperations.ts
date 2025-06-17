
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
import { collateralReservationService } from "./borrowing/collateralReservationService";
import { hasEnoughBalance, formatDecimal } from "@/lib/utils";

export const useBorrowingOperations = () => {
  const [borrowingPositions, setBorrowingPositions] = useState<BorrowingPosition[]>(initialBorrowingPositions);
  const { toast } = useToast();
  const { validateCompleteOperation, prices } = useBorrowingValidation();

  const createBorrowingPosition = async (
    asset: string, 
    amount: number, 
    apr: number,
    collateralAsset: string,
    collateralAmount: number,
    assets: any[]
  ): Promise<boolean> => {
    let reservationId: string | null = null;
    
    try {
      console.log("🏦 [BORROWING] Starting two-phase borrowing operation:", { 
        asset, 
        amount, 
        apr, 
        collateralAsset, 
        collateralAmount 
      });
      
      console.log("🔍 [BORROWING] Phase 1: Complete validation...");
      
      // PHASE 1: Complete validation BEFORE any reservations
      const validation = validateCompleteOperation(asset, amount, collateralAsset, collateralAmount, assets);
      if (!validation.isValid) {
        console.error("❌ [BORROWING] Validation failed:", validation.errors);
        return false;
      }
      
      console.log("✅ [BORROWING] All validations passed");
      
      // PHASE 1.5: Reserve collateral (no balance subtraction yet)
      console.log("🔒 [BORROWING] Phase 1.5: Reserving collateral...");
      reservationId = collateralReservationService.reserveCollateral(collateralAsset, collateralAmount);
      
      console.log("✅ [BORROWING] Collateral reserved with ID:", reservationId);
      
      // PHASE 2: Calculate collateral value
      const collateralValue = borrowingCalculations.calculateCollateralValue(
        collateralAmount,
        collateralAsset,
        prices
      );
      
      console.log("🔒 [BORROWING] Phase 2: Creating borrowing position...");
      
      // PHASE 3: Create borrowing position
      const newPosition = createBorrowingPositionService(
        asset, 
        amount, 
        apr, 
        collateralAsset, 
        collateralAmount, 
        collateralValue
      );
      
      console.log("✅ [BORROWING] Position created:", newPosition.id);
      
      // PHASE 4: Confirm reservation and lock collateral (actually subtract now)
      console.log("🔒 [BORROWING] Phase 4: Confirming reservation and locking collateral...");
      
      const lockSuccessful = collateralReservationService.confirmAndLockCollateral(reservationId);
      
      if (!lockSuccessful) {
        console.error("❌ [BORROWING] Failed to confirm collateral lock");
        toast({
          title: "Erro ao bloquear colateral",
          description: "Não foi possível confirmar o bloqueio do colateral.",
          variant: "destructive",
        });
        return false;
      }
      
      console.log("✅ [BORROWING] Collateral successfully locked");
      
      // PHASE 5: Update positions list
      setBorrowingPositions(prev => {
        const updated = [newPosition, ...prev];
        console.log("📊 [BORROWING] Updated positions count:", updated.length);
        return updated;
      });
      
      console.log("💰 [BORROWING] Phase 5: Adding borrowed asset to wallet...");
      
      // PHASE 6: Add borrowed asset to wallet
      borrowingWalletService.addBorrowedAsset(asset, amount);
      
      toast({
        title: "Empréstimo tomado com sucesso!",
        description: `Você tomou emprestado ${amount} ${asset}. O valor foi creditado na sua carteira. Seu colateral de ${collateralAmount} ${collateralAsset} foi bloqueado.`,
      });
      
      console.log("🎉 [BORROWING] Two-phase operation completed successfully!");
      return true;
      
    } catch (error) {
      console.error("❌ [BORROWING] Error during operation:", error);
      
      // IMPORTANT: Cancel reservation if it exists
      if (reservationId) {
        console.log("🔄 [BORROWING] Cancelling reservation due to error:", reservationId);
        collateralReservationService.cancelReservation(reservationId);
      }
      
      toast({
        title: "Erro ao tomar empréstimo",
        description: "Não foi possível processar seu pedido. Nenhuma alteração foi feita no seu saldo.",
        variant: "destructive",
      });
      return false;
    }
  };
  
  const repayBorrowing = async (id: string, amount: number): Promise<boolean> => {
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
          description: `Você repagou completamente seu empréstimo de ${position.asset} e recuperou seu colateral de ${formatDecimal(position.collateral.amount)} ${position.collateral.asset}. A moeda emprestada foi removida da sua carteira.`,
        });
      } else if (result.newPosition) {
        setBorrowingPositions(prev => {
          const updated = prev.map(p => p.id === id ? result.newPosition! : p);
          console.log("📝 [REPAY] Position updated:", result.newPosition);
          return updated;
        });
        
        toast({
          title: "Pagamento parcial realizado",
          description: `Você repagou ${formatDecimal(amount)} ${position.asset} do seu empréstimo.`,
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
