
import { Asset } from "@/types/wallet";
import { Transaction } from "@/components/trading/TransactionHistory";
import { saveTransactions } from "@/services/crypto/portfolioService";
import { clearChartCache } from "./utilityOperations";

export const useBuyOperations = (
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>,
  transactions: Transaction[],
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>
) => {
  // Add USDT or other asset to wallet directly (for testing)
  const addAssetDirectly = (symbol: string, name: string, amount: number): boolean => {
    console.log(`Adding ${amount} ${symbol} directly to wallet`);
    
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
    
    console.log("Updated assets after addAssetDirectly:", newAssets);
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
    
    // Clear chart cache to force refresh
    clearChartCache();
    
    return true; // Return true to indicate success
  };
  
  // Buy an asset using USDT
  const buyAsset = (symbol: string, name: string, amount: number, price: number): boolean => {
    console.log(`Buying ${amount} ${symbol} at price $${price}`);
    
    try {
      // Calculate the total cost in USDT
      const totalCost = amount * price;
      
      // Check for USDT in assets
      const usdtIndex = assets.findIndex(a => a.symbol.toLowerCase() === "usdt");
      
      // If USDT doesn't exist or is insufficient
      if (usdtIndex === -1 || assets[usdtIndex].amount < totalCost) {
        console.error(`Cannot buy ${amount} ${symbol} - insufficient USDT balance`);
        return false;
      }
      
      // Create a new assets array to update
      const newAssets = [...assets];
      
      // Reduce USDT balance
      newAssets[usdtIndex] = {
        ...newAssets[usdtIndex],
        amount: newAssets[usdtIndex].amount - totalCost,
        value: newAssets[usdtIndex].value - totalCost
      };
      
      // Find if buying asset already exists in portfolio
      const assetIndex = newAssets.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
      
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
      
      console.log("Updated assets after buy:", newAssets);
      setAssets(newAssets);
      
      // Add to transaction history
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
      
      // Clear chart cache to force refresh
      clearChartCache();
      
      return true;
    } catch (error) {
      console.error("Error during buy operation:", error);
      return false;
    }
  };
  
  return {
    buyAsset,
    addAssetDirectly
  };
};
