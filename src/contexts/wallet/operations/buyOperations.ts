
import { Asset, Transaction } from "@/types/wallet";
import { saveTransactions } from "@/services/crypto/portfolioService";

export const useBuyOperations = (
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>,
  transactions: Transaction[],
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>,
  clearChartCache: () => void
) => {
  // Add any asset to wallet directly (for swaps and testing)
  const addAssetDirectly = (symbol: string, name: string, amount: number): boolean => {
    if (!symbol || amount <= 0) {
      console.error(`❌ addAssetDirectly: Invalid asset details: symbol=${symbol}, amount=${amount}`);
      return false;
    }
    
    console.log(`Adding ${amount} ${symbol} (${name}) directly to wallet`);
    
    try {
      // CORREÇÃO: Validações mais rigorosas antes de modificar state
      const assetIndex = assets.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
      const newAssets = [...assets];
      
      // Use the asset's current price if available, or default to 1:1 for USDT
      const price = symbol.toUpperCase() === "USDT" ? 1 : null;
      let totalValue = 0;
      
      if (price) {
        totalValue = amount * price;
      } else {
        totalValue = assetIndex >= 0 
          ? (amount / newAssets[assetIndex].amount) * newAssets[assetIndex].value 
          : amount;
      }
      
      // CORREÇÃO: Verificar se a operação faz sentido antes de executar
      if (assetIndex >= 0) {
        // Verificar se não há problemas com o asset existente
        if (newAssets[assetIndex].amount < 0) {
          console.error(`❌ addAssetDirectly: Asset existente tem amount negativo: ${newAssets[assetIndex].amount}`);
          return false;
        }
        
        newAssets[assetIndex] = {
          ...newAssets[assetIndex],
          amount: newAssets[assetIndex].amount + amount,
          value: newAssets[assetIndex].value + totalValue
        };
        console.log(`✅ Updated existing ${symbol}: new amount=${newAssets[assetIndex].amount}, value=${newAssets[assetIndex].value}`);
      } else {
        newAssets.push({
          symbol,
          name: name || symbol,
          amount,
          value: totalValue
        });
        console.log(`✅ Added new asset ${symbol}: amount=${amount}, value=${totalValue}`);
      }
      
      // CORREÇÃO: Verificar integridade antes de aplicar mudanças
      const hasNegativeAmounts = newAssets.some(asset => asset.amount < 0);
      if (hasNegativeAmounts) {
        console.error(`❌ addAssetDirectly: Operação resultaria em amounts negativos - cancelando`);
        return false;
      }
      
      console.log("Updated assets after addAssetDirectly:", newAssets);
      setAssets(newAssets);
      
      // Add to transaction history
      const newTransaction: Transaction = {
        id: Date.now().toString(),
        type: 'buy',
        symbol,
        amount,
        asset: symbol,
        price: price || 1,
        timestamp: new Date(),
        status: 'completed'
      };
      
      const updatedTransactions = [newTransaction, ...transactions];
      setTransactions(updatedTransactions);
      
      saveTransactions(updatedTransactions);
      clearChartCache();
      
      return true;
    } catch (error) {
      console.error("❌ Error in addAssetDirectly:", error);
      return false;
    }
  };
  
  // Buy an asset using USDT
  const buyAsset = (symbol: string, name: string, amount: number, price: number): boolean => {
    console.log(`🛒 [BUY ASSET] Starting purchase:`, {
      symbol,
      name,
      cryptoAmount: amount,
      unitPrice: price,
      totalCost: amount * price
    });
    
    try {
      // ENHANCED: More rigorous validations at the start
      if (!symbol || amount <= 0 || price <= 0) {
        console.error(`❌ [BUY ASSET] Invalid parameters:`, {
          symbol,
          amount,
          price,
          issue: !symbol ? 'missing symbol' : amount <= 0 ? 'invalid amount' : 'invalid price'
        });
        return false;
      }
      
      const totalCost = amount * price;
      console.log(`💰 [BUY ASSET] Total cost calculation: ${amount} tokens × $${price} = $${totalCost}`);
      
      // Check for USDT in assets
      const usdtIndex = assets.findIndex(a => a.symbol.toLowerCase() === "usdt");
      const currentUsdtBalance = usdtIndex >= 0 ? assets[usdtIndex].amount : 0;
      
      console.log(`💳 [BUY ASSET] USDT Balance Check:`, {
        usdtIndex,
        currentBalance: currentUsdtBalance,
        requiredAmount: totalCost,
        sufficient: currentUsdtBalance >= totalCost
      });
      
      if (usdtIndex === -1 || currentUsdtBalance < totalCost) {
        console.error(`❌ [BUY ASSET] Insufficient USDT:`, {
          available: currentUsdtBalance,
          required: totalCost,
          deficit: totalCost - currentUsdtBalance
        });
        return false;
      }
      
      // ENHANCED: Create new array and verify integrity before applying
      const newAssets = [...assets];
      
      // Reduce USDT balance
      const newUsdtAmount = newAssets[usdtIndex].amount - totalCost;
      console.log(`💸 [BUY ASSET] USDT Deduction: ${newAssets[usdtIndex].amount} - ${totalCost} = ${newUsdtAmount}`);
      
      if (newUsdtAmount < 0) {
        console.error(`❌ [BUY ASSET] Operation would result in negative USDT: ${newUsdtAmount}`);
        return false;
      }
      
      newAssets[usdtIndex] = {
        ...newAssets[usdtIndex],
        amount: newUsdtAmount,
        value: newUsdtAmount
      };
      
      // Find if buying asset already exists in portfolio
      const assetIndex = newAssets.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
      
      if (assetIndex >= 0) {
        // Update existing asset
        const previousAmount = newAssets[assetIndex].amount;
        const previousValue = newAssets[assetIndex].value;
        
        newAssets[assetIndex] = {
          ...newAssets[assetIndex],
          amount: previousAmount + amount,
          value: previousValue + totalCost
        };
        
        console.log(`📈 [BUY ASSET] Updated existing ${symbol}:`, {
          previousAmount,
          newAmount: newAssets[assetIndex].amount,
          addedAmount: amount,
          previousValue,
          newValue: newAssets[assetIndex].value,
          addedValue: totalCost
        });
      } else {
        // Add new asset
        newAssets.push({
          symbol,
          name,
          amount,
          value: totalCost
        });
        
        console.log(`✨ [BUY ASSET] Created new ${symbol} asset:`, {
          amount,
          value: totalCost
        });
      }
      
      // ENHANCED: Final integrity verification
      const hasNegativeAmounts = newAssets.some(asset => asset.amount < 0);
      if (hasNegativeAmounts) {
        console.error(`❌ [BUY ASSET] Operation would result in negative amounts - cancelling`);
        return false;
      }
      
      console.log(`✅ [BUY ASSET] Final asset state:`, newAssets.map(a => ({
        symbol: a.symbol,
        amount: a.amount,
        value: a.value
      })));
      
      setAssets(newAssets);
      
      // Add to transaction history
      const newTransaction: Transaction = {
        id: Date.now().toString(),
        type: 'buy',
        symbol,
        amount,
        asset: symbol,
        price,
        timestamp: new Date(),
        status: 'completed'
      };
      
      const updatedTransactions = [newTransaction, ...transactions];
      setTransactions(updatedTransactions);
      
      saveTransactions(updatedTransactions);
      
      // ENHANCED: Clear chart cache and force portfolio update
      console.log(`🔄 [BUY ASSET] Clearing chart cache and forcing portfolio update`);
      clearChartCache();
      
      // Dispatch portfolio update event to force graph regeneration
      const portfolioUpdateEvent = new CustomEvent('portfolio-data-updated', {
        detail: {
          source: 'buy-operation',
          symbol,
          amount,
          totalCost,
          timestamp: new Date()
        }
      });
      window.dispatchEvent(portfolioUpdateEvent);
      
      console.log(`🎉 [BUY ASSET] Purchase completed successfully!`);
      return true;
    } catch (error) {
      console.error("❌ [BUY ASSET] Error during buy operation:", error);
      return false;
    }
  };
  
  return {
    buyAsset,
    addAssetDirectly
  };
};
