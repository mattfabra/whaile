
import { BorrowingPosition } from "@/types/wallet";
import { 
  createBorrowingPosition as createBorrowingPositionService
} from "@/services/crypto/lending/lendingService";
import { useToast } from "@/hooks/use-toast";
import { useBorrowingValidation } from "./useBorrowingValidation";
import { borrowingWalletService } from "./borrowingWalletService";
import { borrowingCalculations } from "./borrowingCalculations";
import { collateralReservationService } from "./collateralReservationService";

export const useBorrowingOperationsService = () => {
  const { toast } = useToast();
  const { validateCompleteOperation, prices } = useBorrowingValidation();

  const createBorrowingPosition = async (
    asset: string, 
    amount: number, 
    apr: number,
    collateralAsset: string,
    collateralAmount: number,
    assets: any[],
    setBorrowingPositions: React.Dispatch<React.SetStateAction<BorrowingPosition[]>>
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

  return {
    createBorrowingPosition
  };
};
