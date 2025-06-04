
import { Asset } from "@/types/wallet";
import { Transaction } from "@/components/trading/TransactionHistory";
import { clearChartCache } from ".";

const DUST_THRESHOLD = 0.00001;

export const useSellOperations = (
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>,
  transactions: Transaction[],
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>
) => {
  const sellAsset = (symbol: string, amount: number, price: number): boolean => {
    try {
      // CORREÇÃO: Validações mais rigorosas no início
      if (!symbol || amount <= 0 || price <= 0) {
        console.error(`❌ sellAsset: Parâmetros inválidos: symbol=${symbol}, amount=${amount}, price=${price}`);
        return false;
      }

      console.log(`💰 sellAsset: Tentando vender ${amount} ${symbol} at price ${price}`);

      // Find the asset in the portfolio
      const assetIndex = assets.findIndex(
        (a) => a.symbol.toUpperCase() === symbol.toUpperCase()
      );

      if (assetIndex === -1) {
        console.error(`❌ sellAsset: Asset ${symbol} not found in portfolio`);
        return false;
      }

      // CORREÇÃO: Verificar saldo antes de qualquer operação
      const currentAmount = assets[assetIndex].amount;
      if (currentAmount < amount) {
        console.error(`❌ sellAsset: Saldo insuficiente: Tem ${currentAmount} ${symbol}, tentando vender ${amount}`);
        return false;
      }

      // Calculate USDT equivalent
      const usdtAmount = amount * price;
      console.log(`💵 Equivalent in USDT: ${usdtAmount}`);

      // CORREÇÃO: Criar nova array e verificar integridade antes de aplicar
      let updatedAssets = [...assets];
      
      // Subtract from source asset
      const newAmount = currentAmount - amount;
      
      // Determine if asset should be removed completely
      if (newAmount <= DUST_THRESHOLD) {
        console.log(`🗑️ Removing ${symbol} from portfolio completely (balance ≈ 0)`);
        updatedAssets = updatedAssets.filter((_, index) => index !== assetIndex);
        console.log(`After removal, ${symbol} still exists: ${updatedAssets.some(a => a.symbol === symbol)}`);
      } else {
        // Just update the amount if it's a partial sell
        updatedAssets[assetIndex] = {
          ...updatedAssets[assetIndex],
          amount: newAmount
        };
        console.log(`Updated ${symbol} balance to: ${newAmount}`);
      }

      // Add to USDT balance (only for regular sell operations, not for swaps)
      const usdtIndex = updatedAssets.findIndex(
        (a) => a.symbol.toUpperCase() === "USDT"
      );

      if (usdtIndex >= 0) {
        const newUsdtAmount = updatedAssets[usdtIndex].amount + usdtAmount;
        updatedAssets[usdtIndex] = {
          ...updatedAssets[usdtIndex],
          amount: newUsdtAmount,
          value: newUsdtAmount,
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

      // CORREÇÃO: Verificação final de integridade antes de aplicar mudanças
      const hasNegativeAmounts = updatedAssets.some(asset => asset.amount < 0);
      if (hasNegativeAmounts) {
        console.error(`❌ sellAsset: Operação resultaria em amounts negativos - cancelando`);
        return false;
      }

      console.log("✅ Setting new assets array with length:", updatedAssets.length);
      console.log("Assets before update:", assets.map(a => `${a.symbol}: ${a.amount}`));
      console.log("Assets after update:", updatedAssets.map(a => `${a.symbol}: ${a.amount}`));
      setAssets(updatedAssets);
      
      // Only add transaction for actual sell operations (not part of swap)
      const callerFunction = new Error().stack?.split('\n')[2] || '';
      const isSwapOperation = callerFunction.includes('SWAP') || callerFunction.includes('swap');
      
      if (!isSwapOperation) {
        const newTransaction: Transaction = {
          type: "sell",
          symbol,
          amount: amount,
          price: price,
          timestamp: new Date(),
        };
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
      console.error("❌ Error in sellAsset:", error);
      return false;
    }
  };

  return { sellAsset };
};
