
import { Asset } from "@/types/wallet";
import { Transaction } from "@/components/trading/TransactionHistory";
import { saveTransactions } from "@/services/crypto/portfolioService";
import { clearChartCache } from "./utilityOperations";

export const useSellOperations = (
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>,
  transactions: Transaction[],
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>
) => {
  // Sell an asset from the user's wallet
  const sellAsset = (symbol: string, amount: number, price: number): boolean => {
    console.log(`Selling ${amount} ${symbol} at price $${price}`);
    
    try {
      // Find if asset exists in portfolio
      const assetIndex = assets.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
      
      // Asset doesn't exist in portfolio
      if (assetIndex === -1) {
        console.error(`Cannot sell ${symbol} - asset not found in portfolio`);
        return false;
      }
      
      // User doesn't have enough of the asset
      if (assets[assetIndex].amount < amount) {
        console.error(`Cannot sell ${amount} ${symbol} - insufficient balance (${assets[assetIndex].amount})`);
        return false;
      }
      
      // Calculate the sale value in USDT
      const saleValue = amount * price;
      
      // Create a new assets array to update
      const newAssets = [...assets];
      
      // Reduce the amount of the sold asset
      newAssets[assetIndex] = {
        ...newAssets[assetIndex],
        amount: newAssets[assetIndex].amount - amount,
        value: newAssets[assetIndex].value - saleValue
      };
      
      // Find USDT in the assets
      const usdtIndex = newAssets.findIndex(a => a.symbol.toLowerCase() === "usdt");
      
      if (usdtIndex >= 0) {
        // Add the sale value to USDT balance
        newAssets[usdtIndex] = {
          ...newAssets[usdtIndex],
          amount: newAssets[usdtIndex].amount + saleValue,
          value: newAssets[usdtIndex].value + saleValue
        };
      } else {
        // If USDT doesn't exist, add it
        newAssets.push({
          symbol: "USDT",
          name: "Tether",
          amount: saleValue,
          value: saleValue
        });
      }
      
      console.log("Updated assets after sell:", newAssets);
      setAssets(newAssets);
      
      // Add transaction to history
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
      
      // Clear chart cache to force refresh
      clearChartCache();
      
      return true;
    } catch (error) {
      console.error("Error during sell operation:", error);
      return false;
    }
  };
  
  return {
    sellAsset
  };
};
