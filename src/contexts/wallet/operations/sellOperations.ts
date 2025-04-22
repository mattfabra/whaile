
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
  // Sell an asset and increase USDT
  const sellAsset = (symbol: string, amount: number, price: number): boolean => {
    console.log(`Selling ${amount} ${symbol} at $${price}`);
    
    const assetIndex = assets.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
    
    if (assetIndex < 0) {
      console.error(`Asset ${symbol} not found in assets:`, assets);
      throw new Error(`You don't own any ${symbol}`);
    }
    
    const asset = assets[assetIndex];
    
    // Add a tiny buffer (0.000001) to account for potential floating point comparison issues
    if (asset.amount < amount - 0.000001) {
      console.error(`Insufficient balance: ${asset.amount} < ${amount}`);
      throw new Error(`Insufficient ${symbol} balance`);
    }
    
    // Format the values to avoid floating point issues
    const formattedAmount = parseFloat(amount.toFixed(8));
    const formattedPrice = parseFloat(price.toFixed(8));
    const saleValue = parseFloat((formattedAmount * formattedPrice).toFixed(8));
    
    let newAssets = [...assets];
    
    // Calculate remaining amount after sale with fixed precision
    const remainingAmount = parseFloat((asset.amount - formattedAmount).toFixed(8));
    
    console.log(`Sell calculation: ${asset.amount} - ${formattedAmount} = ${remainingAmount} remaining`);
    
    // FIXED: Use a smaller threshold (0.0000001) to handle dust amounts
    const DUST_THRESHOLD = 0.0000001;
    
    // If selling all (or virtually all, accounting for dust), remove the asset entirely
    if (remainingAmount <= DUST_THRESHOLD) {
      // Remove asset completely if amount is effectively zero
      console.log(`Removing ${symbol} completely as balance is effectively zero: ${remainingAmount}`);
      newAssets = newAssets.filter(a => a.symbol.toLowerCase() !== symbol.toLowerCase());
    } else {
      // Update asset amount and value proportionally
      const remainingRatio = remainingAmount / asset.amount;
      const newAssetValue = parseFloat((asset.value * remainingRatio).toFixed(8));
      
      newAssets = newAssets.map(a => {
        if (a.symbol.toLowerCase() === symbol.toLowerCase()) {
          return {
            ...a,
            amount: remainingAmount,
            value: newAssetValue
          };
        }
        return a;
      });
      
      console.log(`Updated ${symbol} to ${remainingAmount} (value: ${newAssetValue})`);
    }
    
    // Add to USDT instead of updating balance
    const usdtIndex = newAssets.findIndex(a => a.symbol.toUpperCase() === "USDT");
    if (usdtIndex >= 0) {
      const newUsdtAmount = parseFloat((newAssets[usdtIndex].amount + saleValue).toFixed(8));
      const newUsdtValue = parseFloat((newAssets[usdtIndex].value + saleValue).toFixed(8));
      
      newAssets = newAssets.map((a, index) => {
        if (index === usdtIndex) {
          return {
            ...a,
            amount: newUsdtAmount,
            value: newUsdtValue
          };
        }
        return a;
      });
      
      console.log(`Updated USDT balance to ${newUsdtAmount}`);
    } else {
      // If no USDT asset exists, create it
      newAssets.push({
        symbol: "USDT",
        name: "Tether",
        amount: parseFloat(saleValue.toFixed(8)),
        value: parseFloat(saleValue.toFixed(8))
      });
      console.log(`Created new USDT asset with amount ${saleValue}`);
    }
    
    console.log("Updated assets after sellAsset:", newAssets);
    
    // Update assets
    setAssets(newAssets);
    
    // Add to transaction history with current timestamp
    const newTransaction: Transaction = {
      type: 'sell',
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
    
    return true;
  };
  
  return {
    sellAsset
  };
};
