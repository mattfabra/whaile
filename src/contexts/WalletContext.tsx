
import { createContext, useContext, useEffect, useState } from "react";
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
  // Use a higher threshold to properly filter out dust assets
  const DUST_THRESHOLD = 0.00001;
  
  // Track whether we've initialized the wallet
  const [initialized, setInitialized] = useState(false);
  
  // Load persisted assets and balance from localStorage
  const storedAssets = loadAssets();
  const storedBalance = loadBalance();
  const storedLendingPositions = loadLendingPositions();
  const storedBorrowingPositions = loadBorrowingPositions();
  
  // Initialize with empty arrays since we'll reset everything
  const assetOps = useAssetOperations([], 0);
  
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
    if (initialized) {
      // Only save assets with non-zero balances that exceed dust threshold
      const filteredAssets = assetOps.assets.filter(asset => asset.amount > DUST_THRESHOLD);
      console.log("Saving filtered assets to localStorage:", filteredAssets);
      saveAssets(filteredAssets);
    }
  }, [assetOps.assets, initialized]);
  
  useEffect(() => {
    if (initialized) {
      saveBalance(assetOps.balance);
    }
  }, [assetOps.balance, initialized]);
  
  // Save lending and borrowing positions to localStorage whenever they change
  useEffect(() => {
    saveLendingPositions(lendingOps.lendingPositions);
  }, [lendingOps.lendingPositions]);
  
  useEffect(() => {
    saveBorrowingPositions(borrowingOps.borrowingPositions);
  }, [borrowingOps.borrowingPositions]);

  // Initialize with ONLY 10,000 USDT for testing - HARD RESET
  useEffect(() => {
    // Define a function to reset wallet to initial state
    const resetWalletToInitialState = () => {
      console.log("=== PERFORMING FULL WALLET RESET ===");
      
      // Clear localStorage of all portfolio-related data
      localStorage.removeItem('whale_assets');
      localStorage.removeItem('whale_transactions');
      localStorage.removeItem('whale_balance');
      localStorage.removeItem('portfolio_chart_data');
      localStorage.removeItem('portfolio_chart_timestamp');
      localStorage.removeItem('portfolio_transaction_digest');
      
      // Clear assets first (removes all existing assets)
      assetOps.setAssets([]);
      
      // Set balance to 0 (we'll use USDT instead)
      assetOps.setBalance(0);
      
      // Add exactly 10,000 USDT using the direct method
      assetOps.addAssetDirectly("USDT", "Tether", 10000);
      
      console.log("Wallet reset complete - only 10,000 USDT remaining");
      
      // Mark as initialized
      setInitialized(true);
    };

    // Execute reset once on component mount
    resetWalletToInitialState();
    
    // Add a portfolio update event listener
    const handlePortfolioUpdated = () => {
      console.log("Portfolio update event received in WalletContext");
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdated);
    
    return () => {
      window.removeEventListener('portfolio-updated', handlePortfolioUpdated);
    };
  }, []);
  
  // Register a listener to handle portfolio-updated events
  useEffect(() => {
    const handleExternalPortfolioUpdate = (event: Event) => {
      if (event instanceof CustomEvent && event.type === 'portfolio-updated') {
        // Force update of portfolio with dust asset cleanup
        const filteredAssets = assetOps.assets.filter(asset => asset.amount > DUST_THRESHOLD);
        
        // Only update if there's a difference
        if (JSON.stringify(filteredAssets) !== JSON.stringify(assetOps.assets)) {
          console.log("WalletContext: Updating assets after portfolio update event");
          assetOps.setAssets([...filteredAssets]);
        }
        
        // If this was a swap operation, log detailed info
        if (event instanceof CustomEvent && event.detail?.source === 'swap-operation') {
          console.log("WalletContext: Processing swap operation:", event.detail);
        }
      }
    };
    
    window.addEventListener('portfolio-updated', handleExternalPortfolioUpdate);
    
    return () => {
      window.removeEventListener('portfolio-updated', handleExternalPortfolioUpdate);
    };
  }, [assetOps.assets, assetOps.setAssets]);
  
  const value: WalletContextType = {
    balance: assetOps.balance,
    // Always filter out zero-balance assets when providing assets to components
    assets: assetOps.assets.filter(asset => asset.amount > DUST_THRESHOLD),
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
