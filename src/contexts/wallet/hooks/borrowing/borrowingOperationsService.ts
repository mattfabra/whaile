
import { BorrowingPosition } from "@/types/wallet";
import { 
  createBorrowingPosition as createBorrowingPositionService
} from "@/services/crypto/lending/lendingService";
import { useToast } from "@/hooks/use-toast";
import { useBorrowingValidation } from "./useBorrowingValidation";
import { borrowingWalletService } from "./borrowingWalletService";
import { borrowingCalculations } from "./borrowingCalculations";
import { collateralManagementService } from "./collateralManagementService";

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
    try {
      console.log("🏦 [BORROWING] Starting borrowing operation with collateral locking:", { 
        asset, 
        amount, 
        apr, 
        collateralAsset, 
        collateralAmount 
      });
      
      // PHASE 1: Complete validation using available balance (considering locked collateral)
      console.log("🔍 [BORROWING] Phase 1: Complete validation...");
      
      const validation = validateCompleteOperation(asset, amount, collateralAsset, collateralAmount, assets);
      if (!validation.isValid) {
        console.error("❌ [BORROWING] Validation failed:", validation.errors);
        return false;
      }
      
      console.log("✅ [BORROWING] All validations passed");
      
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
      
      // PHASE 4: Lock collateral using the new management system
      console.log("🔒 [BORROWING] Phase 4: Locking collateral...");
      
      const lockSuccessful = collateralManagementService.lockCollateral(
        newPosition.id,
        collateralAsset,
        collateralAmount,
        asset,
        amount
      );
      
      if (!lockSuccessful) {
        console.error("❌ [BORROWING] Failed to lock collateral");
        toast({
          title: "Erro ao bloquear colateral",
          description: "Não foi possível bloquear o colateral necessário.",
          variant: "destructive",
        });
        return false;
      }
      
      console.log("✅ [BORROWING] Collateral successfully locked");
      
      // PHASE 5: Actually subtract collateral from wallet
      borrowingWalletService.lockCollateralInWallet(collateralAsset, collateralAmount);
      
      // PHASE 6: Update positions list
      setBorrowingPositions(prev => {
        const updated = [newPosition, ...prev];
        console.log("📊 [BORROWING] Updated positions count:", updated.length);
        return updated;
      });
      
      console.log("💰 [BORROWING] Phase 6: Adding borrowed asset to wallet...");
      
      // PHASE 7: Add borrowed asset to wallet
      borrowingWalletService.addBorrowedAsset(asset, amount);
      
      toast({
        title: "Empréstimo tomado com sucesso!",
        description: `Você tomou emprestado ${amount} ${asset}. O valor foi creditado na sua carteira. Seu colateral de ${collateralAmount} ${collateralAsset} foi bloqueado como garantia.`,
      });
      
      console.log("🎉 [BORROWING] Borrowing operation completed successfully!");
      return true;
      
    } catch (error) {
      console.error("❌ [BORROWING] Error during operation:", error);
      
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
