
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

  // Enhanced lending operations with detailed validation
  const createLendingPosition = async (asset: string, amount: number, apy: number): Promise<boolean> => {
    try {
      console.log("🏦 [LENDING] Starting lending operation:", { asset, amount, apy });
      
      // Create lending position
      const newPosition = createLendingPositionService(asset, amount, apy);
      console.log("✅ [LENDING] Position created successfully:", newPosition.id);
      
      // Update the positions list
      setLendingPositions(prev => {
        const updated = [newPosition, ...prev];
        console.log("📊 [LENDING] Updated positions count:", updated.length);
        return updated;
      });
      
      // Deduct assets from wallet (they're being lent out)
      const deductEvent = new CustomEvent('add-funds-to-wallet', {
        detail: { 
          asset: asset, 
          amount: -amount, // Negative to deduct
          source: 'lending-created'
        }
      });
      window.dispatchEvent(deductEvent);
      console.log("💸 [LENDING] Deducted from wallet:", { asset, amount });
      
      toast({
        title: "Empréstimo realizado",
        description: `Você emprestou ${amount} ${asset} com sucesso. Os tokens saíram da sua carteira e estão gerando juros de ${apy}% ao ano.`,
      });
      
      return true;
    } catch (error) {
      console.error("❌ [LENDING] Error creating lending position:", error);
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
      console.log("🏦 [LENDING WITHDRAW] Starting withdrawal:", { id, amount });
      
      const position = lendingPositions.find(p => p.id === id);
      if (!position) {
        console.error("❌ [LENDING WITHDRAW] Position not found:", id);
        toast({
          title: "Posição não encontrada",
          description: "Não foi possível encontrar sua posição de empréstimo.",
          variant: "destructive"
        });
        return false;
      }
      
      console.log("📋 [LENDING WITHDRAW] Position details:", {
        asset: position.asset,
        principal: position.amount,
        interest: position.interest,
        totalAvailable: position.amount + position.interest
      });
      
      const result = withdrawLendingPosition(id, amount);
      
      if (!result.success) {
        console.error("❌ [LENDING WITHDRAW] Withdrawal failed:", result);
        toast({
          title: "Erro ao retirar",
          description: "Não foi possível processar sua retirada. Verifique se há liquidez suficiente no pool.",
          variant: "destructive"
        });
        return false;
      }
      
      // Add withdrawn amount back to user's wallet
      const addFundsEvent = new CustomEvent('add-funds-to-wallet', {
        detail: { 
          asset: position.asset, 
          amount: amount,
          source: 'lending-withdrawal'
        }
      });
      window.dispatchEvent(addFundsEvent);
      
      console.log("💰 [LENDING WITHDRAW] Credited to wallet:", { asset: position.asset, amount });
      
      // Update positions list
      if (result.removedPosition) {
        setLendingPositions(prev => {
          const updated = prev.filter(p => p.id !== id);
          console.log("🗑️ [LENDING WITHDRAW] Position removed, remaining:", updated.length);
          return updated;
        });
      } else if (result.newPosition) {
        setLendingPositions(prev => {
          const updated = prev.map(p => p.id === id ? result.newPosition! : p);
          console.log("📝 [LENDING WITHDRAW] Position updated:", result.newPosition);
          return updated;
        });
      }
      
      toast({
        title: "Resgate realizado",
        description: `Você resgatou ${amount} ${position.asset} com sucesso. O valor foi creditado na sua carteira.`,
      });
      
      return result.success;
    } catch (error) {
      console.error("❌ [LENDING WITHDRAW] Error:", error);
      toast({
        title: "Erro ao retirar",
        description: "Não foi possível processar sua retirada.",
        variant: "destructive",
      });
      return false;
    }
  };

  // Enhanced borrowing operations with detailed validation and LTV checks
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
      
      // Verify the user has enough collateral
      if (prices.length === 0) {
        console.error("❌ [BORROWING] No price data available");
        toast({
          title: "Erro ao processar",
          description: "Não foi possível obter os preços dos ativos.",
          variant: "destructive",
        });
        return false;
      }
      
      // Calculate and validate collateral requirements
      const minRequiredCollateral = calculateRequiredCollateral(
        asset,
        amount,
        collateralAsset,
        prices
      );
      
      console.log("💎 [BORROWING] Collateral validation:", {
        provided: collateralAmount,
        required: minRequiredCollateral,
        ltvRatio: FIXED_LTV_RATIO,
        sufficient: collateralAmount >= minRequiredCollateral
      });
      
      if (collateralAmount < minRequiredCollateral) {
        console.error("❌ [BORROWING] Insufficient collateral");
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
      
      console.log("💰 [BORROWING] Collateral value calculation:", {
        price: collateralPrice,
        amount: collateralAmount,
        totalValue: collateralValue
      });
      
      // Remove collateral from wallet (it's being locked)
      const lockCollateralEvent = new CustomEvent('add-funds-to-wallet', {
        detail: { 
          asset: collateralAsset, 
          amount: -collateralAmount, // Negative to deduct/lock
          source: 'collateral-locked'
        }
      });
      window.dispatchEvent(lockCollateralEvent);
      console.log("🔒 [BORROWING] Collateral locked:", { collateralAsset, collateralAmount });
      
      // Create borrowing position
      const newPosition = createBorrowingPositionService(
        asset, 
        amount, 
        apr, 
        collateralAsset, 
        collateralAmount, 
        collateralValue
      );
      
      console.log("✅ [BORROWING] Position created:", newPosition.id);
      
      // Update positions list
      setBorrowingPositions(prev => {
        const updated = [newPosition, ...prev];
        console.log("📊 [BORROWING] Updated positions count:", updated.length);
        return updated;
      });
      
      // Add borrowed asset to wallet
      const addBorrowedAssetEvent = new CustomEvent('add-funds-to-wallet', {
        detail: { 
          asset: asset, 
          amount: amount,
          source: 'borrowing-created'
        }
      });
      window.dispatchEvent(addBorrowedAssetEvent);
      console.log("💰 [BORROWING] Borrowed asset added to wallet:", { asset, amount });
      
      toast({
        title: "Empréstimo tomado",
        description: `Você tomou emprestado ${amount} ${asset} com sucesso. O valor foi creditado na sua carteira. Seu colateral de ${collateralAmount} ${collateralAsset} está bloqueado.`,
      });
      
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
      
      const totalDebt = position.amount + position.interest;
      console.log("💳 [REPAY] Debt details:", {
        principal: position.amount,
        interest: position.interest,
        totalDebt: totalDebt,
        repaymentAmount: amount,
        isFullRepayment: amount >= totalDebt
      });
      
      // For full repayment, ensure the amount covers the total debt
      if (amount >= totalDebt) {
        amount = totalDebt; // Ensure we repay exactly the debt amount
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
      const deductFundsEvent = new CustomEvent('add-funds-to-wallet', {
        detail: { 
          asset: position.asset, 
          amount: -amount, // Negative to deduct
          source: 'borrowing-repayment'
        }
      });
      window.dispatchEvent(deductFundsEvent);
      console.log("💸 [REPAY] Repayment deducted from wallet:", { asset: position.asset, amount });
      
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
        
        console.log("🔓 [REPAY] Collateral returned to wallet:", position.collateral);
        
        setBorrowingPositions(prev => {
          const updated = prev.filter(p => p.id !== id);
          console.log("🗑️ [REPAY] Position removed, remaining:", updated.length);
          return updated;
        });
        
        toast({
          title: "Empréstimo quitado",
          description: `Você repagou completamente seu empréstimo de ${position.asset} e recuperou seu colateral de ${position.collateral.amount} ${position.collateral.asset}.`,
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
