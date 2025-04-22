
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
    
    // Format amount and price to fixed precision to avoid floating point issues
    const formattedAmount = parseFloat(amount.toFixed(8));
    const formattedPrice = parseFloat(price.toFixed(8));
    
    // Calculate total cost with high precision
    const totalCost = parseFloat((formattedAmount * formattedPrice).toFixed(8));
    
    console.log("Buy calculation:", {
      amount,
      formattedAmount,
      price,
      formattedPrice,
      totalCost
    });
    
    // Find USDT in assets
    const usdtAssetIndex = assets.findIndex(a => a.symbol.toUpperCase() === "USDT");
    
    if (usdtAssetIndex === -1) {
      console.error("No USDT found in assets:", assets);
      throw new Error("Insufficient USDT balance");
    }
    
    // Format USDT balance to fixed precision for comparison
    const usdtBalance = assets[usdtAssetIndex].amount;
    const formattedUsdtBalance = parseFloat(usdtBalance.toFixed(8));
    
    console.log(`USDT comparison: ${formattedUsdtBalance} >= ${totalCost}, Difference: ${formattedUsdtBalance - totalCost}`);
    
    // Add a small buffer (0.000001) to avoid floating point comparison issues
    if (formattedUsdtBalance < totalCost - 0.000001) {
      console.error(`USDT balance too low: ${formattedUsdtBalance} < ${totalCost}`);
      throw new Error(`Insufficient USDT balance. Need $${totalCost.toFixed(2)} but have $${usdtBalance.toFixed(2)}`);
    }
    
    // Create new assets array to avoid direct mutation
    const newAssets = [...assets];
    
    // Deduct from USDT with consistent precision
    newAssets[usdtAssetIndex] = {
      ...newAssets[usdtAssetIndex],
      amount: parseFloat((newAssets[usdtAssetIndex].amount - totalCost).toFixed(8)),
      value: parseFloat((newAssets[usdtAssetIndex].value - totalCost).toFixed(8))
    };
    
    // Remove USDT completely if balance becomes effectively zero
    if (newAssets[usdtAssetIndex].amount <= 0.000001) {
      console.log("Removing USDT completely as balance is effectively zero");
      newAssets.splice(usdtAssetIndex, 1);
    }
    
    // Find if target asset already exists in portfolio
    const assetIndex = newAssets.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
    
    if (assetIndex >= 0) {
      // Update existing asset with precise calculations
      newAssets[assetIndex] = {
        ...newAssets[assetIndex],
        amount: parseFloat((newAssets[assetIndex].amount + formattedAmount).toFixed(8)),
        value: parseFloat((newAssets[assetIndex].value + totalCost).toFixed(8))
      };
    } else {
      // Add new asset with precise values
      newAssets.push({
        symbol,
        name,
        amount: formattedAmount,
        value: totalCost
      });
    }
    
    console.log("Updated assets after buyAsset:", newAssets);
    
    // Update assets
    setAssets(newAssets);
    
    // Add to transaction history with current timestamp for reliability
    const newTransaction: Transaction = {
      type: 'buy',
      symbol,
      amount: formattedAmount,
      price: formattedPrice,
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
