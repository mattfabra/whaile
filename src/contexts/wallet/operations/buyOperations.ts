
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
  // Add USDT or other asset to wallet
  const addAssetDirectly = (symbol: string, name: string, amount: number) => {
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
  };
  
  // Buy an asset using USDT directly from assets rather than using balance
  const buyAsset = (symbol: string, name: string, amount: number, price: number) => {
    console.log(`Buying ${amount} ${symbol} at $${price}`);
    
    const totalCost = parseFloat((amount * price).toFixed(8));
    
    // Find USDT in assets
    const usdtAssetIndex = assets.findIndex(a => a.symbol.toUpperCase() === "USDT");
    
    if (usdtAssetIndex === -1) {
      console.error("No USDT found in assets:", assets);
      throw new Error("Insufficient USDT balance");
    }
    
    // Improved verification with tolerance to allow purchases with exact balance
    const usdtBalance = assets[usdtAssetIndex].amount;
    console.log(`USDT balance: ${usdtBalance}, Total cost: ${totalCost}, Difference: ${usdtBalance - totalCost}`);
    
    // Add a small tolerance (0.000001) to handle floating point precision issues
    // Use >= instead of > to allow exact balance matches
    if (usdtBalance + 0.000001 < totalCost) {
      console.error(`USDT balance too low: ${usdtBalance} < ${totalCost}`);
      throw new Error("Insufficient USDT balance");
    }
    
    // Create new assets array to avoid direct mutation
    const newAssets = [...assets];
    
    // Deduct from USDT
    newAssets[usdtAssetIndex] = {
      ...newAssets[usdtAssetIndex],
      amount: parseFloat((newAssets[usdtAssetIndex].amount - totalCost).toFixed(8)),
      value: parseFloat((newAssets[usdtAssetIndex].value - totalCost).toFixed(8))
    };
    
    // Find if target asset already exists in portfolio
    const assetIndex = newAssets.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
    
    if (assetIndex >= 0) {
      // Update existing asset
      newAssets[assetIndex] = {
        ...newAssets[assetIndex],
        amount: parseFloat((newAssets[assetIndex].amount + amount).toFixed(8)),
        value: parseFloat((newAssets[assetIndex].value + totalCost).toFixed(8))
      };
    } else {
      // Add new asset
      newAssets.push({
        symbol,
        name,
        amount: parseFloat(amount.toFixed(8)),
        value: parseFloat(totalCost.toFixed(8))
      });
    }
    
    console.log("Updated assets after buyAsset:", newAssets);
    
    // Update assets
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
  
  return {
    buyAsset,
    addAssetDirectly
  };
};
