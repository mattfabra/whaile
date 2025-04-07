
import { useState, useEffect } from "react";
import { Asset } from "@/types/wallet";
import { Transaction } from "@/components/trading/TransactionHistory";
import { loadTransactions, saveTransactions } from "@/services/crypto/portfolioService";

export const useAssetOperations = (initialAssets: Asset[], initialBalance: number) => {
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
      const filteredAssets = assets.filter(asset => asset.amount > 0);
      if (filteredAssets.length !== assets.length) {
        setAssets(filteredAssets);
      }
    }
  }, [assets]);
  
  // Add USDT or other asset to wallet
  const addAssetDirectly = (symbol: string, name: string, amount: number) => {
    // Find if asset already exists in portfolio
    const assetIndex = assets.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
    const newAssets = [...assets];
    
    const price = 1; // Assuming 1:1 for USDT
    const totalValue = amount * price;
    
    if (assetIndex >= 0) {
      // Update existing asset
      newAssets[assetIndex] = {
        ...newAssets[assetIndex],
        amount: newAssets[assetIndex].amount + amount,
        value: newAssets[assetIndex].value + totalValue
      };
    } else {
      // Add new asset
      newAssets.push({
        symbol,
        name,
        amount,
        value: totalValue
      });
    }
    
    setAssets(newAssets);
    
    // Add to transaction history with current timestamp for reliability
    const newTransaction: Transaction = {
      type: 'buy',
      symbol,
      amount,
      price,
      timestamp: new Date()
    };
    
    const updatedTransactions = [newTransaction, ...transactions];
    setTransactions(updatedTransactions);
    
    // Ensure we save transactions immediately
    saveTransactions(updatedTransactions);
    
    // Clear chart cache to force refresh after transaction
    clearChartCache();
  };
  
  // Helper function to clear chart cache
  const clearChartCache = () => {
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');
  };
  
  // Buy an asset
  const buyAsset = (symbol: string, name: string, amount: number, price: number) => {
    const totalCost = amount * price;
    
    if (balance < totalCost) {
      throw new Error("Insufficient balance");
    }
    
    // Find if asset already exists in portfolio
    const assetIndex = assets.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
    const newAssets = [...assets];
    
    if (assetIndex >= 0) {
      // Update existing asset
      newAssets[assetIndex] = {
        ...newAssets[assetIndex],
        amount: newAssets[assetIndex].amount + amount,
        value: newAssets[assetIndex].value + totalCost
      };
    } else {
      // Add new asset
      newAssets.push({
        symbol,
        name,
        amount,
        value: totalCost
      });
    }
    
    // Update balance and assets
    setBalance(prevBalance => prevBalance - totalCost);
    setAssets(newAssets);
    
    // Add to transaction history with current timestamp for reliability
    const newTransaction: Transaction = {
      type: 'buy',
      symbol,
      amount,
      price,
      timestamp: new Date()
    };
    
    const updatedTransactions = [newTransaction, ...transactions];
    setTransactions(updatedTransactions);
    
    // Ensure we save transactions immediately
    saveTransactions(updatedTransactions);
    
    // Clear chart cache to force refresh after transaction
    clearChartCache();
  };
  
  // Sell an asset
  const sellAsset = (symbol: string, amount: number, price: number) => {
    const assetIndex = assets.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
    
    if (assetIndex < 0) {
      throw new Error(`You don't own any ${symbol}`);
    }
    
    const asset = assets[assetIndex];
    
    if (asset.amount < amount) {
      throw new Error(`Insufficient ${symbol} balance`);
    }
    
    const saleValue = amount * price;
    const newAssets = [...assets];
    
    // Calculate remaining amount after sale
    const remainingAmount = newAssets[assetIndex].amount - amount;
    
    // If selling all (or virtually all, accounting for dust), remove the asset entirely
    if (remainingAmount <= 0.000001) {
      // Remove asset completely if amount is effectively zero
      newAssets.splice(assetIndex, 1);
    } else {
      // Update asset amount and value proportionally
      const remainingRatio = remainingAmount / asset.amount;
      newAssets[assetIndex] = {
        ...newAssets[assetIndex],
        amount: remainingAmount,
        value: asset.value * remainingRatio
      };
    }
    
    // Update balance and assets
    setBalance(prevBalance => prevBalance + saleValue);
    setAssets(newAssets);
    
    // Add to transaction history with current timestamp
    const newTransaction: Transaction = {
      type: 'sell',
      symbol,
      amount,
      price,
      timestamp: new Date()
    };
    
    const updatedTransactions = [newTransaction, ...transactions];
    setTransactions(updatedTransactions);
    
    // Ensure we save transactions immediately
    saveTransactions(updatedTransactions);
    
    // Clear chart cache to force refresh after transaction
    clearChartCache();
  };
  
  return {
    assets,
    setAssets,
    balance,
    setBalance,
    transactions,
    addFunds,
    buyAsset,
    sellAsset,
    addAssetDirectly
  };
};
