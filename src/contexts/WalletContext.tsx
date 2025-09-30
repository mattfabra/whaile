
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
import { useRepaymentOperationsService } from "./wallet/hooks/borrowing/repaymentOperationsService";

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  console.log("🏦 [WALLET PROVIDER] Initializing WalletProvider");
  
  const portfolioState = usePortfolioState();
  const { repayBorrowing: repayBorrowingService } = useRepaymentOperationsService();
  const { assetOps, stakingOps } = useWalletOperations(
    [], // Initial assets
    0, // Initial balance
    portfolioState.stakingPositions // Pass existing staking positions to operations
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
    stakingOps.stakingPositions // Pass staking positions to wallet persistence
  );
  
  // Use the refactored balance management hook
  const { calculateEffectiveBalance, enhancedAddFunds, addAssetToWallet, deductFromAsset } = useWalletBalance({
    assets: assetOps.assets,
    setAssets: assetOps.setAssets,
    balance: assetOps.balance,
    addFunds: assetOps.addFunds
  });
  
  // Use the refactored event handlers hook
  useWalletEventHandlers({
    assets: assetOps.assets,
    setAssets: assetOps.setAssets
  });

  // Create borrowing position with access to current assets
  const createBorrowingPosition = (
    asset: string, 
    amount: number, 
    apr: number,
    collateralAsset: string,
    collateralAmount: number
  ) => {
    return portfolioState.createBorrowingPositionWrapper(assetOps.assets)(
      asset, amount, apr, collateralAsset, collateralAmount
    );
  };

  // Create repayBorrowing wrapper with access to current balance and assets
  const repayBorrowing = (id: string, amount: number) => {
    return repayBorrowingService(
      id, 
      amount, 
      portfolioState.borrowingPositions, 
      portfolioState.setBorrowingPositions, 
      calculateEffectiveBalance(), 
      assetOps.assets
    );
  };
  
  const value: WalletContextType = {
    balance: calculateEffectiveBalance(), // Use calculated effective balance
    // Enhanced asset filtering with better validation
    assets: assetOps.assets.filter(asset => asset.amount > 0.00001),
    stakingPositions: stakingOps.stakingPositions,
    lendingPositions: portfolioState.lendingPositions,
    borrowingPositions: portfolioState.borrowingPositions,
    transactions: assetOps.transactions,
    addFunds: enhancedAddFunds,
    buyAsset: assetOps.buyAsset,
    sellAsset: assetOps.sellAsset,
    createStakingPosition: stakingOps.createStakingPosition,
    createLendingPosition: portfolioState.createLendingPosition,
    createBorrowingPosition, // Use the wrapper function
    withdrawStaking: stakingOps.withdrawStaking,
    withdrawLending: portfolioState.withdrawLending,
    repayBorrowing, // Use the wrapper function
    addAsset: addAssetToWallet,
    addAssetDirectly: assetOps.addAssetDirectly,
    setAssets: assetOps.setAssets,
    setBorrowingPositions: portfolioState.setBorrowingPositions,
    deductFromAsset // Add the new function to context
  } as any; // Type assertion needed for new property

  console.log("🏦 [WALLET PROVIDER] Context value created, rendering children");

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
