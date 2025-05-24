import { createContext, useContext } from "react";
import { WalletContextType } from "@/types/wallet";
import { usePortfolioState } from "./wallet/hooks/usePortfolioState";
import { useWalletOperations } from "./wallet/hooks/useWalletOperations";
import { useInterestAccrual } from "./wallet/useInterestAccrual";
import { useWalletInitialization } from "./wallet/hooks/useWalletInitialization";
import { usePortfolioUpdates } from "./wallet/hooks/usePortfolioUpdates";
import { useWalletPersistence } from "./wallet/hooks/useWalletPersistence";

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const portfolioState = usePortfolioState();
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
  
  // REMOVE the direct usage of useLending and useBorrowing hooks here
  // and instead use the functions from portfolioState
  
  const value: WalletContextType = {
    balance: assetOps.balance,
    // CRITICAL FIX: Ensure we only expose assets with actual balances
    assets: assetOps.assets.filter(asset => asset.amount > 0.00001),
    stakingPositions: stakingOps.stakingPositions,
    lendingPositions: portfolioState.lendingPositions,
    borrowingPositions: portfolioState.borrowingPositions,
    transactions: assetOps.transactions,
    // Enhanced addFunds to handle all DEX operations consistently
    addFunds: (amount: number) => {
      console.log(`DEX Balance Update: ${amount > 0 ? '+' : ''}${amount.toFixed(2)}`);
      assetOps.addFunds(amount);
      
      // Dispatch balance update event for real-time UI updates
      const event = new CustomEvent('dex-balance-updated', {
        detail: { newBalance: assetOps.balance + amount, change: amount }
      });
      window.dispatchEvent(event);
    },
    buyAsset: assetOps.buyAsset,
    sellAsset: assetOps.sellAsset,
    createStakingPosition: stakingOps.createStakingPosition,
    createLendingPosition: portfolioState.createLendingPosition,
    createBorrowingPosition: portfolioState.createBorrowingPosition,
    withdrawStaking: stakingOps.withdrawStaking,
    withdrawLending: portfolioState.withdrawLending,
    repayBorrowing: portfolioState.repayBorrowing,
    addAsset: (symbol: string, amount: number, value: number) => {
      const existingAssetIndex = assetOps.assets.findIndex(a => a.symbol === symbol);
      
      if (existingAssetIndex >= 0) {
        const newAssets = [...assetOps.assets];
        newAssets[existingAssetIndex].amount += amount;
        newAssets[existingAssetIndex].value += value;
        assetOps.setAssets(newAssets);
      } else {
        assetOps.setAssets([...assetOps.assets, { 
          symbol, 
          name: symbol,
          amount, 
          value 
        }]);
      }
    },
    addAssetDirectly: assetOps.addAssetDirectly,
    setAssets: assetOps.setAssets,
    setBorrowingPositions: portfolioState.setBorrowingPositions
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
};
