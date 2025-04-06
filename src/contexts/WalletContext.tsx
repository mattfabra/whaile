
import { createContext, useContext, useEffect, useState } from "react";
import { useAssetOperations } from "./wallet/useAssetOperations";
import { useStakingOperations } from "./wallet/useStakingOperations";
import { useLendingOperations } from "./wallet/useLendingOperations";
import { useBorrowingOperations } from "./wallet/useBorrowingOperations";
import { useInterestAccrual } from "./wallet/useInterestAccrual";
import { initialAssets, initialStakingPositions, initialLendingPositions, initialBorrowingPositions } from "./wallet/initialState";
import { WalletContextType } from "@/types/wallet";
import { toast } from "sonner";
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

const FIRST_VISIT_KEY = 'whaile_first_visit';

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isFirstVisit, setIsFirstVisit] = useState(false);
  
  // Check if this is the first visit
  useEffect(() => {
    const firstVisit = localStorage.getItem(FIRST_VISIT_KEY);
    if (!firstVisit) {
      setIsFirstVisit(true);
      localStorage.setItem(FIRST_VISIT_KEY, 'false');
    }
  }, []);
  
  // Load persisted assets and balance from localStorage, or use initialState if not available
  const storedAssets = loadAssets();
  const storedBalance = loadBalance();
  const storedLendingPositions = loadLendingPositions();
  const storedBorrowingPositions = loadBorrowingPositions();
  
  // Use the stored values if they exist, otherwise use the initial values
  const assetOps = useAssetOperations(
    storedAssets.length > 0 ? storedAssets : initialAssets, 
    storedBalance || 10000 // Default to 10000 if no balance is stored
  );
  
  // Show welcome message with USDT bonus for first-time visitors
  useEffect(() => {
    if (isFirstVisit) {
      setTimeout(() => {
        toast("Bem-vindo à versão de teste da WhAiLe! 🎉", {
          description: "Você recebeu 10.000 USDT para testar nossa plataforma.",
          duration: 6000,
        });
      }, 1500);
    }
  }, [isFirstVisit]);
  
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
  useEffect(() => {
    saveAssets(assetOps.assets);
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
  
  const value: WalletContextType = {
    balance: assetOps.balance,
    assets: assetOps.assets,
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
