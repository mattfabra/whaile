
import { createContext, useContext, useEffect } from "react";
import { useAssetOperations } from "./wallet/useAssetOperations";
import { useStakingOperations } from "./wallet/useStakingOperations";
import { useLendingOperations } from "./wallet/useLendingOperations";
import { useBorrowingOperations } from "./wallet/useBorrowingOperations";
import { useInterestAccrual } from "./wallet/useInterestAccrual";
import { initialStakingPositions, initialLendingPositions, initialBorrowingPositions } from "./wallet/initialState";
import { WalletContextType } from "@/types/wallet";
import { 
  loadAssets, 
  saveAssets, 
  loadBalance, 
  saveBalance 
} from "@/services/crypto/portfolioService";
import {
  loadLendingPositions,
  saveLendingPositions,
  loadBorrowingPositions,
  saveBorrowingPositions
} from "@/services/crypto/lendingService";

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load persisted assets and balance from localStorage, or use initialState if not available
  const storedAssets = loadAssets();
  const storedBalance = loadBalance();
  const storedLendingPositions = loadLendingPositions();
  const storedBorrowingPositions = loadBorrowingPositions();
  
  // Filter out any assets with zero balances from stored assets
  const filteredStoredAssets = storedAssets.filter(asset => asset.amount > 0);
  
  // Use the stored values if they exist, otherwise use the initial values
  const assetOps = useAssetOperations(
    filteredStoredAssets.length > 0 ? filteredStoredAssets : [], 
    storedBalance || 10000 // Default to 10000 if no balance is stored
  );
  
  const stakingOps = useStakingOperations(initialStakingPositions, assetOps.assets, assetOps.setAssets);
  const lendingOps = useLendingOperations(
    storedLendingPositions.length > 0 ? storedLendingPositions : initialLendingPositions, 
    assetOps.assets, 
    assetOps.setAssets
  );
  const borrowingOps = useBorrowingOperations(
    storedBorrowingPositions.length > 0 ? storedBorrowingPositions : initialBorrowingPositions, 
    assetOps.assets, 
    assetOps.setAssets
  );
  
  useInterestAccrual(stakingOps.setStakingPositions, lendingOps.setLendingPositions, borrowingOps.setBorrowingPositions);
  
  // Save assets and balance to localStorage whenever they change
  // Filter out zero balance assets before saving
  useEffect(() => {
    // Only save assets with non-zero balances
    const filteredAssets = assetOps.assets.filter(asset => asset.amount > 0);
    saveAssets(filteredAssets);
  }, [assetOps.assets]);
  
  useEffect(() => {
    saveBalance(assetOps.balance);
  }, [assetOps.balance]);
  
  // Save lending and borrowing positions to localStorage whenever they change
  useEffect(() => {
    saveLendingPositions(lendingOps.lendingPositions);
  }, [lendingOps.lendingPositions]);
  
  useEffect(() => {
    saveBorrowingPositions(borrowingOps.borrowingPositions);
  }, [borrowingOps.borrowingPositions]);

  // Initialize with 10,000 USDT for testing
  useEffect(() => {
    // Clear all localStorage to ensure we start completely fresh
    localStorage.removeItem('whale_assets');
    localStorage.removeItem('whale_balance');
    localStorage.removeItem('whale_lending_positions');
    localStorage.removeItem('whale_borrowing_positions');
    localStorage.removeItem('whale_transactions');
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');

    // Only add USDT if we don't already have it
    if (!assetOps.assets.some(asset => asset.symbol.toUpperCase() === "USDT")) {
      // Clear any existing assets first for testing
      assetOps.setAssets([]);
      // Set balance to 0 (we're going to use USDT instead)
      assetOps.setBalance(0);
      // Add exactly 10,000 USDT
      assetOps.addAssetDirectly("USDT", "Tether", 10000);
    } else if (assetOps.assets.some(asset => 
        asset.symbol.toUpperCase() === "USDT" && 
        asset.amount !== 10000)) {
      // If USDT exists but not exactly 10000, correct it
      const newAssets = assetOps.assets.map(asset => {
        if (asset.symbol.toUpperCase() === "USDT") {
          return { ...asset, amount: 10000, value: 10000 };
        }
        return asset;
      });
      assetOps.setAssets(newAssets);
    }
  }, []);
  
  const value: WalletContextType = {
    balance: assetOps.balance,
    // Always filter out zero-balance assets when providing assets to components
    assets: assetOps.assets.filter(asset => asset.amount > 0),
    stakingPositions: stakingOps.stakingPositions,
    lendingPositions: lendingOps.lendingPositions,
    borrowingPositions: borrowingOps.borrowingPositions,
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
      // Implementation of addAsset function
      const existingAssetIndex = assetOps.assets.findIndex(a => a.symbol === symbol);
      
      if (existingAssetIndex >= 0) {
        const newAssets = [...assetOps.assets];
        newAssets[existingAssetIndex].amount += amount;
        newAssets[existingAssetIndex].value += value;
        assetOps.setAssets(newAssets);
      } else {
        assetOps.setAssets([...assetOps.assets, { 
          symbol, 
          name: symbol, // Using symbol as name if not provided
          amount, 
          value 
        }]);
      }
    },
    addAssetDirectly: assetOps.addAssetDirectly,
    // Add the missing properties to fix the TypeScript errors
    setAssets: assetOps.setAssets,
    setBorrowingPositions: borrowingOps.setBorrowingPositions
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
