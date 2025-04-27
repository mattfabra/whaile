
import { createContext, useContext } from "react";
import { WalletContextType } from "@/types/wallet";
import { usePortfolioState } from "./wallet/hooks/usePortfolioState";
import { useWalletOperations } from "./wallet/hooks/useWalletOperations";
import { useInterestAccrual } from "./wallet/useInterestAccrual";
import { useWalletInitialization } from "./wallet/hooks/useWalletInitialization";
import { usePortfolioUpdates } from "./wallet/hooks/usePortfolioUpdates";
import { useWalletPersistence } from "./wallet/hooks/useWalletPersistence";

// Define consistent dust threshold across app
const DUST_THRESHOLD = 0.00001;

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const portfolioState = usePortfolioState();
  const { assetOps, stakingOps, lendingOps, borrowingOps } = useWalletOperations();
  
  useInterestAccrual(
    portfolioState.setStakingPositions,
    portfolioState.setLendingPositions,
    portfolioState.setBorrowingPositions
  );
  
  useWalletInitialization(assetOps);
  usePortfolioUpdates(assetOps.assets, assetOps.setAssets);
  useWalletPersistence(
    // CRITICAL FIX: Only persist assets with non-dust balances
    assetOps.assets.filter(asset => asset.amount > DUST_THRESHOLD),
    assetOps.balance,
    portfolioState.initialized,
    portfolioState.lendingPositions,
    portfolioState.borrowingPositions
  );
  
  const value: WalletContextType = {
    balance: assetOps.balance,
    // CRITICAL FIX: Ensure we only expose assets with actual balances
    assets: assetOps.assets.filter(asset => asset.amount > DUST_THRESHOLD),
    stakingPositions: portfolioState.stakingPositions,
    lendingPositions: portfolioState.lendingPositions,
    borrowingPositions: portfolioState.borrowingPositions,
    transactions: assetOps.transactions,
    addFunds: assetOps.addFunds,
    buyAsset: assetOps.buyAsset,
    sellAsset: assetOps.sellAsset,
    createStakingPosition: stakingOps.createStakingPosition,
    createLendingPosition: lendingOps.createLendingPosition,
    createBorrowingPosition: borrowingOps.createBorrowingPosition,
    withdrawStaking: stakingOps.withdrawStaking,
    withdrawLending: lendingOps.withdrawLending,
    repayBorrowing: borrowingOps.repayBorrowing,
    addAsset: (symbol: string, amount: number, value: number) => {
      // CRITICAL FIX: Don't add assets with dust amounts
      if (amount <= DUST_THRESHOLD) {
        console.log(`Skipping addition of ${symbol} with dust amount ${amount}`);
        return;
      }
      
      const existingAssetIndex = assetOps.assets.findIndex(a => 
        a.symbol.toUpperCase() === symbol.toUpperCase()
      );
      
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
