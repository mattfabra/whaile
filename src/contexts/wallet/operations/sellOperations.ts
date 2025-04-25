
import { Asset } from "@/types/wallet";
import { Transaction } from "@/components/trading/TransactionHistory";
import { clearChartCache } from ".";

// Explicitly defining the DUST_THRESHOLD to be consistent across all files
const DUST_THRESHOLD = 0.00001;

export const useSellOperations = (
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>,
  transactions: Transaction[],
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>
) => {
  // Enhanced sell asset function with explicit asset removal when balance becomes zero
  const sellAsset = (symbol: string, amount: number, price: number): boolean => {
    try {
      if (!symbol || amount <= 0 || price <= 0) {
        console.error("Invalid sell parameters:", { symbol, amount, price });
        return false;
      }

      console.log(`Selling ${amount} ${symbol} at price ${price}`);

      // Find the asset in the portfolio
      const assetIndex = assets.findIndex(
        (a) => a.symbol.toUpperCase() === symbol.toUpperCase()
      );

      if (assetIndex === -1) {
        console.error(`Asset ${symbol} not found in portfolio`);
        return false;
      }

      // Check if there's enough balance
      if (assets[assetIndex].amount < amount) {
        console.error(
          `Insufficient balance: Has ${assets[assetIndex].amount} ${symbol}, trying to sell ${amount}`
        );
        return false;
      }

      // Calculate USDT equivalent
      const usdtAmount = amount * price;
      console.log(`Equivalent in USDT: ${usdtAmount}`);

      // Find USDT in portfolio or create it
      const usdtIndex = assets.findIndex(
        (a) => a.symbol.toUpperCase() === "USDT"
      );

      // Create a new transaction for history - Note the lowercase 'sell'
      const newTransaction: Transaction = {
        type: "sell",
        symbol,
        amount: amount,
        price: price,
        timestamp: new Date(),
      };

      // Create a new array instead of mutating the existing one
      let updatedAssets = [...assets];

      // Subtract from source asset
      const newAmount = updatedAssets[assetIndex].amount - amount;
      
      // CRITICAL FIX: More aggressive asset removal with stricter threshold check
      // If we're selling the entire balance (or very close to it), remove the asset
      if (newAmount <= DUST_THRESHOLD) {
        // Asset amount is zero or dust - remove it completely
        console.log(`CRITICAL: Removing ${symbol} from portfolio completely (balance ≈ 0)`);
        // Remove the asset from the array COMPLETELY - this is the critical fix
        updatedAssets = updatedAssets.filter((_, index) => index !== assetIndex);
        console.log(`After removal, asset still exists: ${updatedAssets.some(a => a.symbol === symbol)}`);
      } else {
        // Just update the amount if it's a partial sell
        updatedAssets[assetIndex] = {
          ...updatedAssets[assetIndex],
          amount: newAmount
        };
        console.log(`Updated ${symbol} balance to: ${newAmount}`);
      }

      // Add to USDT balance (only for regular sell operations, not for swaps)
      if (usdtIndex >= 0) {
        updatedAssets[usdtIndex] = {
          ...updatedAssets[usdtIndex],
          amount: updatedAssets[usdtIndex].amount + usdtAmount,
          value: updatedAssets[usdtIndex].value + usdtAmount,
        };
      } else {
        // Create USDT entry if it doesn't exist
        updatedAssets.push({
          symbol: "USDT",
          name: "Tether",
          amount: usdtAmount,
          value: usdtAmount,
        });
      }

      // CRITICAL FIX: Update state with the new assets array and log the result
      console.log("CRITICAL: Setting new assets array with length:", updatedAssets.length);
      console.log("Assets before update:", assets.map(a => `${a.symbol}: ${a.amount}`));
      console.log("Assets after update:", updatedAssets.map(a => `${a.symbol}: ${a.amount}`));
      setAssets(updatedAssets);
      
      // Only add transaction for actual sell operations (not part of swap)
      const callerFunction = new Error().stack?.split('\n')[2] || '';
      const isSwapOperation = callerFunction.includes('SWAP') || callerFunction.includes('swap');
      
      if (!isSwapOperation) {
        setTransactions([...transactions, newTransaction]);
      }

      // Clear chart cache after sell operation
      clearChartCache()
        .then(() => {
          console.log("Chart cache cleared after sell operation");
        })
        .catch((error) => {
          console.error("Failed to clear chart cache:", error);
        });

      // Broadcast the change with detailed info
      const event = new CustomEvent("portfolio-updated", {
        detail: {
          source: "sell-operation",
          symbol,
          amount,
          newAmount,
          assetRemoved: newAmount <= DUST_THRESHOLD,
          usdtAmount,
          timestamp: Date.now(),
        },
      });
      window.dispatchEvent(event);

      return true;
    } catch (error) {
      console.error("Error in sellAsset:", error);
      return false;
    }
  };

  return { sellAsset };
};
