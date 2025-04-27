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
  // Add any asset to wallet directly (for swaps and testing)
  const addAssetDirectly = (symbol: string, name: string, amount: number): boolean => {
    if (!symbol || amount <= 0) {
      console.error(`Invalid asset details: symbol=${symbol}, amount=${amount}`);
      return false;
    }
    
    console.log(`Adding ${amount} ${symbol} (${name}) directly to wallet`);
    
    try {
      // Find if asset already exists in portfolio
      const assetIndex = assets.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
      const newAssets = [...assets];
      
      // Use the asset's current price if available, or default to 1:1 for USDT
      const price = symbol.toUpperCase() === "USDT" ? 1 : null;
      let totalValue = 0;
      
      if (price) {
        // Direct price available (e.g., USDT)
        totalValue = amount * price;
      } else {
        // For other assets, we'll get the value from previous asset if it exists
        // otherwise we'll set a placeholder value that will be updated later
        totalValue = assetIndex >= 0 
          ? (amount / newAssets[assetIndex].amount) * newAssets[assetIndex].value 
          : amount; // This is a placeholder, will be updated by portfolio value calculator
      }
      
      if (assetIndex >= 0) {
        // Update existing asset
        newAssets[assetIndex] = {
          ...newAssets[assetIndex],
          amount: newAssets[assetIndex].amount + amount,
          value: newAssets[assetIndex].value + totalValue
        };
        console.log(`Updated existing ${symbol}: new amount=${newAssets[assetIndex].amount}, value=${newAssets[assetIndex].value}`);
      } else {
        // Add new asset
        newAssets.push({
          symbol,
          name: name || symbol, // Use name if provided, otherwise use symbol
          amount,
          value: totalValue
        });
        console.log(`Added new asset ${symbol}: amount=${amount}, value=${totalValue}`);
      }
      
      console.log("Updated assets after addAssetDirectly:", newAssets);
      setAssets(newAssets);
      
      // Dispatch event to notify portfolio components
      const portfolioUpdateEvent = new CustomEvent('portfolio-updated', {
        detail: { 
          source: 'asset-direct-add',
          symbol,
          amount,
          timestamp: Date.now() 
        }
      });
      window.dispatchEvent(portfolioUpdateEvent);
      
      // Add to transaction history with current timestamp for reliability
      const newTransaction: Transaction = {
        type: 'buy',
        symbol,
        amount,
        price: price || 1, // Use 1 as placeholder if no price available
        timestamp: new Date()
      };
      
      const updatedTransactions = [newTransaction, ...transactions];
      setTransactions(updatedTransactions);
      
      // Ensure we save transactions immediately
      saveTransactions(updatedTransactions);
      
      // Clear chart cache to force refresh
      clearChartCache();
      
      return true; // Return true to indicate success
    } catch (error) {
      console.error("Error in addAssetDirectly:", error);
      return false;
    }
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
