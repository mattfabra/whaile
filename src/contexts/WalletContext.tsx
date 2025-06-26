
import { createContext, useContext } from "react";
import { WalletContextType } from "@/types/wallet";
import { usePortfolioState } from "./wallet/hooks/usePortfolioState";
import { useWalletOperations } from "./wallet/hooks/useWalletOperations";
import { useInterestAccrual } from "./wallet/useInterestAccrual";
import { useWalletInitialization } from "./wallet/hooks/useWalletInitialization";
import { usePortfolioUpdates } from "./wallet/hooks/usePortfolioUpdates";
import { useWalletPersistence } from "./wallet/hooks/useWalletPersistence";
import { useWalletEventHandlers } from "./wallet/hooks/useWalletEventHandlers";
import { useWalletBalance } from "./wallet/hooks/useWalletBalance";
import { ConsolidatedLendingOperations } from "@/services/crypto/lending/core/consolidatedOperations";
import { useToast } from "@/hooks/use-toast";

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  console.log("🏦 [WALLET PROVIDER] Initializing WalletProvider with consolidated system");
  
  const { toast } = useToast();
  const portfolioState = usePortfolioState();
  const { assetOps, stakingOps } = useWalletOperations(
    [], // Initial assets
    0, // Initial balance
    portfolioState.stakingPositions
  );
  
  useInterestAccrual(
    stakingOps.setStakingPositions,
    portfolioState.setLendingPositions,
    portfolioState.setBorrowingPositions
  );
  
  useWalletInitialization(assetOps);
  usePortfolioUpdates(assetOps.assets, assetOps.setAssets);
  useWalletPersistence(
    assetOps.assets,
    assetOps.balance,
    portfolioState.initialized,
    portfolioState.lendingPositions,
    portfolioState.borrowingPositions,
    stakingOps.stakingPositions
  );
  
  const { calculateEffectiveBalance, enhancedAddFunds, addAssetToWallet } = useWalletBalance({
    assets: assetOps.assets,
    setAssets: assetOps.setAssets,
    balance: assetOps.balance,
    addFunds: assetOps.addFunds
  });
  
  useWalletEventHandlers({
    assets: assetOps.assets,
    setAssets: assetOps.setAssets
  });

  // CONSOLIDATED SYSTEM: Replace old implementations with unified operations
  const createLendingPosition = async (asset: string, amount: number, apy: number): Promise<boolean> => {
    console.log("🏦 [WALLET CONTEXT] Using consolidated lending creation");
    
    const result = ConsolidatedLendingOperations.createLendingPosition(
      asset, amount, apy, assetOps.assets, calculateEffectiveBalance()
    );
    
    if (result.success) {
      // Trigger state updates
      portfolioState.setLendingPositions(prev => {
        const updated = [result.data, ...prev];
        console.log("✅ [WALLET CONTEXT] Lending positions updated via consolidated system");
        return updated;
      });
      
      // Update wallet balance
      assetOps.setAssets(prev => {
        const updated = prev.map(a => 
          a.symbol.toUpperCase() === asset.toUpperCase() 
            ? { ...a, amount: Math.max(0, a.amount - amount) }
            : a
        );
        console.log("💸 [WALLET CONTEXT] Assets updated after lending creation");
        return updated;
      });
      
      toast({
        title: "Empréstimo criado",
        description: result.message,
      });
    } else {
      toast({
        title: "Erro ao criar empréstimo",
        description: result.message,
        variant: "destructive",
      });
    }
    
    return result.success;
  };

  const withdrawLending = async (id: string, amount: number): Promise<boolean> => {
    console.log("🏦 [WALLET CONTEXT] Using consolidated lending withdrawal");
    
    const result = ConsolidatedLendingOperations.withdrawLending(
      id, amount, assetOps.assets, calculateEffectiveBalance()
    );
    
    if (result.success) {
      // Update lending positions
      if (result.data?.isFullWithdrawal) {
        portfolioState.setLendingPositions(prev => prev.filter(p => p.id !== id));
      } else if (result.data?.remainingPosition) {
        portfolioState.setLendingPositions(prev => 
          prev.map(p => p.id === id ? result.data.remainingPosition : p)
        );
      }
      
      // Credit withdrawn amount to wallet
      const position = portfolioState.lendingPositions.find(p => p.id === id);
      if (position) {
        assetOps.setAssets(prev => {
          const updated = prev.map(a => 
            a.symbol.toUpperCase() === position.asset.toUpperCase()
              ? { ...a, amount: a.amount + amount }
              : a
          );
          console.log("💰 [WALLET CONTEXT] Assets credited after lending withdrawal");
          return updated;
        });
      }
      
      toast({
        title: "Retirada realizada",
        description: result.message,
      });
    } else {
      toast({
        title: "Erro na retirada",
        description: result.message,
        variant: "destructive",
      });
    }
    
    return result.success;
  };

  const repayBorrowing = async (id: string, amount: number): Promise<boolean> => {
    console.log("🏦 [WALLET CONTEXT] Using consolidated borrowing repayment");
    
    const result = ConsolidatedLendingOperations.repayBorrowing(
      id, amount, assetOps.assets, calculateEffectiveBalance()
    );
    
    if (result.success) {
      // Update borrowing positions
      if (result.data?.isFullRepayment) {
        portfolioState.setBorrowingPositions(prev => prev.filter(p => p.id !== id));
        
        // Release collateral if full repayment
        if (result.data.collateralReleased) {
          console.log("🔓 [WALLET CONTEXT] Collateral released after full repayment");
        }
      } else {
        const position = portfolioState.borrowingPositions.find(p => p.id === id);
        if (position) {
          const updatedPosition = {
            ...position,
            amount: position.amount + (position.interest || 0) - amount,
            interest: 0
          };
          portfolioState.setBorrowingPositions(prev => 
            prev.map(p => p.id === id ? updatedPosition : p)
          );
        }
      }
      
      // Deduct repayment from balance
      assetOps.setAssets(prev => {
        const updated = prev.map(a => 
          a.symbol.toUpperCase() === 'USDT' // Assuming USDT repayment
            ? { ...a, amount: Math.max(0, a.amount - amount) }
            : a
        );
        console.log("💸 [WALLET CONTEXT] Balance deducted after repayment");
        return updated;
      });
      
      toast({
        title: "Pagamento realizado",
        description: result.message,
      });
    } else {
      toast({
        title: "Erro no pagamento",
        description: result.message,
        variant: "destructive",
      });
    }
    
    return result.success;
  };

  // Create borrowing position with consolidated validation
  const createBorrowingPosition = async (
    asset: string, 
    amount: number, 
    apr: number,
    collateralAsset: string,
    collateralAmount: number
  ): Promise<boolean> => {
    console.log("🏦 [WALLET CONTEXT] Using legacy borrowing creation (to be migrated)");
    
    // For now, use the existing implementation but with enhanced validation
    return portfolioState.createBorrowingPositionWrapper(assetOps.assets)(
      asset, amount, apr, collateralAsset, collateralAmount
    );
  };
  
  const value: WalletContextType = {
    balance: calculateEffectiveBalance(),
    assets: assetOps.assets.filter(asset => asset.amount > 0.00001),
    stakingPositions: stakingOps.stakingPositions,
    lendingPositions: portfolioState.lendingPositions,
    borrowingPositions: portfolioState.borrowingPositions,
    transactions: assetOps.transactions,
    addFunds: enhancedAddFunds,
    buyAsset: assetOps.buyAsset,
    sellAsset: assetOps.sellAsset,
    createStakingPosition: stakingOps.createStakingPosition,
    createLendingPosition, // Using consolidated system
    createBorrowingPosition,
    withdrawStaking: stakingOps.withdrawStaking,
    withdrawLending, // Using consolidated system
    repayBorrowing, // Using consolidated system
    addAsset: addAssetToWallet,
    addAssetDirectly: assetOps.addAssetDirectly,
    setAssets: assetOps.setAssets,
    setBorrowingPositions: portfolioState.setBorrowingPositions
  };

  console.log("🏦 [WALLET PROVIDER] Context value created with consolidated system");

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  console.log("🏦 [USE WALLET] Hook called");
  const context = useContext(WalletContext);
  if (context === undefined) {
    console.error("🚨 [USE WALLET] Context is undefined - useWallet must be used within a WalletProvider");
    throw new Error("useWallet must be used within a WalletProvider");
  }
  console.log("🏦 [USE WALLET] Context found successfully");
  return context;
};
