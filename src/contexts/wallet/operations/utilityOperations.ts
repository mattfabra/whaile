import { useState, useEffect } from "react";
import { Asset } from "@/types/wallet";
import { Transaction } from "@/components/trading/TransactionHistory";
import { loadTransactions, saveTransactions } from "@/services/crypto/portfolioService";

// Helper function to clear chart cache
export const clearChartCache = () => {
  // Clear all portfolio-related cache keys
  localStorage.removeItem('portfolio_chart_data');
  localStorage.removeItem('portfolio_chart_timestamp');
  localStorage.removeItem('portfolio_transaction_digest');
  
  // Force a delay to ensure DOM updates before any potential rerenders
  return new Promise<void>(resolve => {
    setTimeout(() => {
      resolve();
    }, 50);
  });
};

export const useUtilityOperations = (initialAssets: Asset[], initialBalance: number) => {
  const [assets, setAssets] = useState<Asset[]>(initialAssets);
  const [balance, setBalance] = useState<number>(initialBalance);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  // Load transactions from localStorage on component mount
  useEffect(() => {
    const storedTransactions = loadTransactions();
    if (storedTransactions.length > 0) {
      setTransactions(storedTransactions);
    }
  }, []);
  
  // Add funds to balance
  const addFunds = (amount: number) => {
    setBalance(prevBalance => prevBalance + amount);
  };
  
  // Filter out zero balance assets whenever assets change
  useEffect(() => {
    if (assets.length > 0) {
      // Use a smaller threshold (0.000001) to handle floating point precision issues
      const filteredAssets = assets.filter(asset => asset.amount > 0.000001);
      if (filteredAssets.length !== assets.length) {
        console.log("Filtered out zero balance assets:", 
          assets.filter(asset => asset.amount <= 0.000001).map(a => a.symbol));
        setAssets(filteredAssets);
      }
    }
  }, [assets]);
  
  return {
    assets,
    setAssets,
    balance,
    setBalance,
    transactions,
    setTransactions,
    addFunds,
    clearChartCache
  };
};
