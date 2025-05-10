
import { useState } from "react";
import { Asset, StakingPosition, LendingPosition, BorrowingPosition } from "@/types/wallet";
import { initialStakingPositions, initialLendingPositions, initialBorrowingPositions } from "../initialState";
import { 
  createLendingPosition as createLendingPositionService,
  withdrawLendingPosition,
  createBorrowingPosition as createBorrowingPositionService,
  repayBorrowingPosition
} from "@/services/crypto/lending/lendingService";
import { useToast } from "@/hooks/use-toast";

export const usePortfolioState = () => {
  const [initialized, setInitialized] = useState(false);
  const [stakingPositions, setStakingPositions] = useState<StakingPosition[]>(initialStakingPositions);
  const [lendingPositions, setLendingPositions] = useState<LendingPosition[]>(initialLendingPositions);
  const [borrowingPositions, setBorrowingPositions] = useState<BorrowingPosition[]>(initialBorrowingPositions);
  const { toast } = useToast();

  // Lending operations
  const createLendingPosition = async (asset: string, amount: number, apy: number): Promise<boolean> => {
    try {
      // Create lending position
      const newPosition = createLendingPositionService(asset, amount, apy);
      
      // Update the positions list
      setLendingPositions(prev => [newPosition, ...prev]);
      
      toast({
        title: "Empréstimo realizado",
        description: `Você emprestou ${amount} ${asset} com sucesso.`,
      });
      
      return true;
    } catch (error) {
      console.error("Error creating lending position:", error);
      toast({
        title: "Erro ao emprestar",
        description: "Não foi possível processar seu empréstimo.",
        variant: "destructive",
      });
      return false;
    }
  };
  
  const withdrawLending = async (id: string, amount: number): Promise<boolean> => {
    try {
      const result = withdrawLendingPosition(id, amount);
      
      if (!result.success) {
        toast({
          title: "Erro ao retirar",
          description: "Não foi possível processar sua retirada.",
          variant: "destructive"
        });
        return false;
      }
      
      // Update positions list
      if (result.removedPosition) {
        setLendingPositions(prev => prev.filter(p => p.id !== id));
      } else if (result.newPosition) {
        setLendingPositions(prev => prev.map(p => p.id === id ? result.newPosition! : p));
      }
      
      return result.success;
    } catch (error) {
      console.error("Error withdrawing lending position:", error);
      toast({
        title: "Erro ao retirar",
        description: "Não foi possível processar sua retirada.",
        variant: "destructive",
      });
      return false;
    }
  };

  // Borrowing operations
  const createBorrowingPosition = async (
    asset: string, 
    amount: number, 
    apr: number,
    collateralAsset: string,
    collateralAmount: number
  ): Promise<boolean> => {
    try {
      // Calculate collateral value (simplified)
      const collateralValue = collateralAmount;
      
      // Create borrowing position
      const newPosition = createBorrowingPositionService(
        asset, 
        amount, 
        apr, 
        collateralAsset, 
        collateralAmount, 
        collateralValue
      );
      
      // Update positions list
      setBorrowingPositions(prev => [newPosition, ...prev]);
      
      toast({
        title: "Empréstimo tomado",
        description: `Você tomou emprestado ${amount} ${asset} com sucesso.`,
      });
      
      return true;
    } catch (error) {
      console.error("Error creating borrowing position:", error);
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
      const result = repayBorrowingPosition(id, amount);
      
      if (!result.success) {
        toast({
          title: "Erro ao repagar",
          description: "Não foi possível processar seu pagamento.",
          variant: "destructive"
        });
        return false;
      }
      
      // Update positions list
      if (result.removedPosition) {
        setBorrowingPositions(prev => prev.filter(p => p.id !== id));
      } else if (result.newPosition) {
        setBorrowingPositions(prev => prev.map(p => p.id === id ? result.newPosition! : p));
      }
      
      return result.success;
    } catch (error) {
      console.error("Error repaying borrowing position:", error);
      toast({
        title: "Erro ao repagar",
        description: "Não foi possível processar seu pagamento.",
        variant: "destructive",
      });
      return false;
    }
  };

  return {
    initialized,
    setInitialized,
    stakingPositions,
    setStakingPositions,
    lendingPositions,
    setLendingPositions,
    borrowingPositions,
    setBorrowingPositions,
    createLendingPosition,
    withdrawLending,
    createBorrowingPosition,
    repayBorrowing
  };
};
