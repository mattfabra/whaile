
import { useState } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { TradeDetails, TradeResult } from "../types";
import { toast } from "sonner";

export const useTradeActions = () => {
  const { 
    assets, 
    buyAsset, 
    sellAsset, 
    addAssetDirectly 
  } = useWallet();
  const { prices } = useCryptoPrices();
  
  // Execute trade based on trade type
  const executeTrade = async (tradeDetails: TradeDetails): Promise<TradeResult> => {
    try {
      const { 
        type, 
        fromCrypto, 
        toCrypto, 
        fromAmount, 
        toAmount, 
        price 
      } = tradeDetails;
      
      console.log(`Executing ${type} trade:`, tradeDetails);
      
      // Validate if the user has enough balance
      const fromAsset = assets.find(a => a.symbol.toUpperCase() === fromCrypto.toUpperCase());
      
      if (!fromAsset || fromAsset.amount < fromAmount) {
        return {
          success: false,
          message: `Saldo insuficiente de ${fromCrypto}`,
        };
      }
      
      // Get crypto names if not provided
      const fromCryptoName = tradeDetails.fromCryptoName || 
        fromAsset.name || 
        fromCrypto;
      
      const toCryptoInfo = prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase());
      const toCryptoName = tradeDetails.toCryptoName || 
        toCryptoInfo?.name || 
        toCrypto;
      
      // Execute trade based on type
      let success = false;
      
      if (type === "BUY") {
        // BUY - pay in USDT, receive the target crypto
        if (fromCrypto.toUpperCase() !== "USDT") {
          return {
            success: false,
            message: "Compras só podem ser realizadas com USDT",
          };
        }
        
        // Call buyAsset and store the result
        success = Boolean(buyAsset(toCrypto, toCryptoName, toAmount, price));
        
        if (!success) {
          return {
            success: false,
            message: `Falha ao comprar ${toCrypto}`,
          };
        }
      } 
      else if (type === "SELL") {
        // SELL - pay in the source crypto, receive USDT
        if (toCrypto.toUpperCase() !== "USDT") {
          return {
            success: false,
            message: "Vendas só podem ser convertidas para USDT",
          };
        }
        
        // Call sellAsset and store the result
        success = Boolean(sellAsset(fromCrypto, fromAmount, price));
        
        if (!success) {
          return {
            success: false,
            message: `Falha ao vender ${fromCrypto}`,
          };
        }
      } 
      else if (type === "SWAP") {
        console.log(`SWAP operation: ${fromAmount} ${fromCrypto} → ${toAmount} ${toCrypto}`);
        
        // Get current prices for both assets
        const fromCryptoPrice = prices.find(p => p.symbol.toUpperCase() === fromCrypto.toUpperCase())?.price || 0;
        const toCryptoPrice = prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase())?.price || 0;
        
        if (fromCryptoPrice <= 0 || toCryptoPrice <= 0) {
          return {
            success: false,
            message: `Não foi possível obter os preços atualizados para ${fromCrypto} ou ${toCrypto}`,
          };
        }
        
        // Calculate USD equivalent value
        const usdValue = fromAmount * fromCryptoPrice;
        console.log(`Value in USD: ${usdValue}`);
        
        // Calculate amount of target crypto to receive
        const targetAmount = usdValue / toCryptoPrice;
        console.log(`Target amount of ${toCrypto}: ${targetAmount}`);
        
        // FIXED SWAP SEQUENCE: First ensure the sell operation completely removes/debits the asset
        console.log(`SWAP STEP 1: Selling ${fromAmount} ${fromCrypto} at price ${fromCryptoPrice}`);
        
        // Get initial asset list for debugging
        const initialAssets = [...assets];
        console.log("Assets before swap:", initialAssets.map(a => `${a.symbol}: ${a.amount}`));
        
        // Execute sell operation with EXPLICIT amounts
        const sellSuccess = Boolean(sellAsset(fromCrypto, fromAmount, fromCryptoPrice));
        
        if (!sellSuccess) {
          console.error(`Failed to sell ${fromAmount} ${fromCrypto}`);
          return {
            success: false,
            message: `Falha ao debitar ${fromCrypto} da sua carteira`,
          };
        }
        
        // Force a small delay to ensure state update completes
        await new Promise(resolve => setTimeout(resolve, 50));
        
        // Verify the asset was actually debited
        const assetsAfterSell = [...assets];
        console.log("Assets after sell step:", assetsAfterSell.map(a => `${a.symbol}: ${a.amount}`));
        
        // Then add the target asset
        console.log(`SWAP STEP 2: Adding ${targetAmount} ${toCrypto}`);
        const buySuccess = Boolean(addAssetDirectly(toCrypto, toCryptoName, targetAmount));
        
        if (!buySuccess) {
          console.error(`Failed to add ${targetAmount} ${toCrypto}`);
          // If adding target asset fails, try to restore the original asset
          // This is a rollback mechanism
          addAssetDirectly(fromCrypto, fromCryptoName, fromAmount);
          
          return {
            success: false,
            message: `Falha ao adicionar ${toCrypto} à sua carteira`,
          };
        }
        
        // Verify final state after both operations
        console.log("Final assets after swap:", assets.map(a => `${a.symbol}: ${a.amount}`));
        
        // Dispatch comprehensive swap completion event
        const portfolioUpdateEvent = new CustomEvent('portfolio-updated', {
          detail: { 
            timestamp: Date.now(),
            source: 'swap-operation-complete',
            fromCrypto,
            toCrypto,
            fromAmount,
            toAmount: targetAmount,
            usdValue,
            fromCryptoPrice,
            toCryptoPrice,
            fullSwap: true 
          }
        });
        
        // Dispatch the event to notify other components
        window.dispatchEvent(portfolioUpdateEvent);
        
        // Add a delayed final refresh to ensure UI updates
        setTimeout(() => {
          const finalRefreshEvent = new CustomEvent('portfolio-updated', {
            detail: { 
              timestamp: Date.now(),
              source: 'swap-final-refresh',
              operation: 'swap',
              forceCleanup: true
            }
          });
          window.dispatchEvent(finalRefreshEvent);
        }, 300);
        
        success = true;
        console.log(`Swap completed successfully: ${fromAmount} ${fromCrypto} → ${targetAmount} ${toCrypto}`);
      }
      
      if (success) {
        return {
          success: true,
          message: "Operação realizada com sucesso",
        };
      } else {
        return {
          success: false,
          message: "Falha ao processar a operação. Tente novamente.",
        };
      }
    } catch (error) {
      console.error("Trade execution error:", error);
      return {
        success: false,
        message: "Erro ao executar a transação",
        errorDetails: error instanceof Error ? error.message : "Erro desconhecido",
      };
    }
  };
  
  return { executeTrade };
};
