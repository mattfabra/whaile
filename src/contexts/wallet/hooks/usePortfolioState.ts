
import { useState } from "react";
import { Asset, StakingPosition, LendingPosition, BorrowingPosition } from "@/types/wallet";
import { initialStakingPositions, initialLendingPositions, initialBorrowingPositions } from "../initialState";
import { 
  createLendingPosition as createLendingPositionService,
  withdrawLendingPosition,
  createBorrowingPosition as createBorrowingPositionService,
  repayBorrowingPosition
} from "@/services/crypto/lending/lendingService";
import { 
  calculateRequiredCollateral,
  FIXED_LTV_RATIO
} from "@/services/crypto/ltvService";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useToast } from "@/hooks/use-toast";

export const usePortfolioState = () => {
  const [initialized, setInitialized] = useState(false);
  const [stakingPositions, setStakingPositions] = useState<StakingPosition[]>(initialStakingPositions);
  const [lendingPositions, setLendingPositions] = useState<LendingPosition[]>(initialLendingPositions);
  const [borrowingPositions, setBorrowingPositions] = useState<BorrowingPosition[]>(initialBorrowingPositions);
  const { toast } = useToast();
  const { prices } = useCryptoPrices();

  // Lending operations
  const createLendingPosition = async (asset: string, amount: number, apy: number): Promise<boolean> => {
    try {
      console.log("Creating lending position:", { asset, amount, apy });
      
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
      console.log("Withdrawing lending position:", { id, amount });
      
      const position = lendingPositions.find(p => p.id === id);
      if (!position) {
        console.error("Position not found:", id);
        toast({
          title: "Posição não encontrada",
          description: "Não foi possível encontrar sua posição de empréstimo.",
          variant: "destructive"
        });
        return false;
      }
      
      const result = withdrawLendingPosition(id, amount);
      
      if (!result.success) {
        console.error("Withdrawal failed:", result);
        toast({
          title: "Erro ao retirar",
          description: "Não foi possível processar sua retirada. Verifique se há liquidez suficiente no pool.",
          variant: "destructive"
        });
        return false;
      }
      
      // CRITICAL FIX: Credit the withdrawn amount to user's wallet
      // Dispatch event to add funds back to wallet
      const addFundsEvent = new CustomEvent('add-funds-to-wallet', {
        detail: { 
          asset: position.asset, 
          amount: amount,
          source: 'lending-withdrawal'
        }
      });
      window.dispatchEvent(addFundsEvent);
      
      console.log("Credited to wallet:", { asset: position.asset, amount });
      
      // Update positions list
      if (result.removedPosition) {
        setLendingPositions(prev => prev.filter(p => p.id !== id));
      } else if (result.newPosition) {
        setLendingPositions(prev => prev.map(p => p.id === id ? result.newPosition! : p));
      }
      
      toast({
        title: "Resgate realizado",
        description: `Você resgatou ${amount} ${position.asset} com sucesso.`,
      });
      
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

  // Borrowing operations with fixed LTV of 45%
  const createBorrowingPosition = async (
    asset: string, 
    amount: number, 
    apr: number,
    collateralAsset: string,
    collateralAmount: number
  ): Promise<boolean> => {
    try {
      console.log("Creating borrowing position:", { asset, amount, apr, collateralAsset, collateralAmount });
      
      // Verify the user has enough collateral
      if (prices.length === 0) {
        toast({
          title: "Erro ao processar",
          description: "Não foi possível obter os preços dos ativos.",
          variant: "destructive",
        });
        return false;
      }
      
      // Calculate minimum required collateral based on 45% LTV
      const minRequiredCollateral = calculateRequiredCollateral(
        asset,
        amount,
        collateralAsset,
        prices
      );
      
      // Check if provided collateral meets the minimum requirement
      if (collateralAmount < minRequiredCollateral) {
        toast({
          title: "Colateral insuficiente",
          description: `O colateral mínimo necessário é ${minRequiredCollateral.toFixed(6)} ${collateralAsset} (LTV de ${FIXED_LTV_RATIO * 100}%).`,
          variant: "destructive"
        });
        return false;
      }
      
      // Calculate collateral value in USD for storage
      const collateralPrice = prices.find(p => p.symbol === collateralAsset)?.price || 1;
      const collateralValue = collateralAmount * collateralPrice;
      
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
      
      // Add borrowed asset to wallet
      const addBorrowedAssetEvent = new CustomEvent('add-funds-to-wallet', {
        detail: { 
          asset: asset, 
          amount: amount,
          source: 'borrowing-created'
        }
      });
      window.dispatchEvent(addBorrowedAssetEvent);
      
      toast({
        title: "Empréstimo tomado",
        description: `Você tomou emprestado ${amount} ${asset} com sucesso usando ${collateralAmount} ${collateralAsset} como colateral.`,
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
      console.log("Repaying borrowing position:", { id, amount });
      
      const position = borrowingPositions.find(p => p.id === id);
      
      if (!position) {
        console.error("Position not found:", id);
        toast({
          title: "Posição não encontrada",
          description: "Não foi possível encontrar sua posição de empréstimo.",
          variant: "destructive"
        });
        return false;
      }
      
      const totalDebt = position.amount + position.interest;
      console.log("Total debt to repay:", totalDebt);
      
      // For full repayment, ensure the amount covers the total debt
      if (amount >= totalDebt) {
        amount = totalDebt; // Ensure we repay exactly the debt amount
      }
      
      const result = repayBorrowingPosition(id, amount);
      
      if (!result.success) {
        console.error("Repayment failed:", result);
        toast({
          title: "Erro ao repagar",
          description: "Não foi possível processar seu pagamento.",
          variant: "destructive"
        });
        return false;
      }
      
      // Deduct the repayment amount from user's wallet
      const deductFundsEvent = new CustomEvent('add-funds-to-wallet', {
        detail: { 
          asset: position.asset, 
          amount: -amount, // Negative to deduct
          source: 'borrowing-repayment'
        }
      });
      window.dispatchEvent(deductFundsEvent);
      
      // If fully repaid, return collateral to wallet
      if (result.removedPosition && position.collateral) {
        const returnCollateralEvent = new CustomEvent('add-funds-to-wallet', {
          detail: { 
            asset: position.collateral.asset, 
            amount: position.collateral.amount,
            source: 'collateral-return'
          }
        });
        window.dispatchEvent(returnCollateralEvent);
        
        console.log("Returned collateral to wallet:", position.collateral);
      }
      
      // Update positions list
      if (result.removedPosition) {
        setBorrowingPositions(prev => prev.filter(p => p.id !== id));
        
        toast({
          title: "Empréstimo quitado",
          description: `Você repagou completamente seu empréstimo de ${position.asset} e recuperou seu colateral de ${position.collateral.amount} ${position.collateral.asset}.`,
        });
      } else if (result.newPosition) {
        setBorrowingPositions(prev => prev.map(p => p.id === id ? result.newPosition! : p));
        
        toast({
          title: "Pagamento parcial realizado",
          description: `Você repagou ${amount} ${position.asset} do seu empréstimo.`,
        });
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
