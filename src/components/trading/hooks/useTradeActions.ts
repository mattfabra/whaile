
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
      } 
      else if (type === "SWAP") {
        // SWAP - first sell the source crypto for its equivalent in USDT
        const fromPrice = prices.find(p => p.symbol.toUpperCase() === fromCrypto.toUpperCase())?.price || 0;
        
        if (fromPrice <= 0) {
          return {
            success: false,
            message: `Não foi possível obter o preço de ${fromCrypto}`,
          };
        }
        
        // Convert from asset to USDT with explicit boolean conversion
        const sellSuccess = Boolean(sellAsset(fromCrypto, fromAmount, fromPrice));
        
        if (!sellSuccess) {
          return {
            success: false,
            message: `Falha ao converter ${fromCrypto} para USDT`,
          };
        }
        
        // Then use the USDT to buy the target asset
        const toPrice = prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase())?.price || 0;
        
        if (toPrice <= 0) {
          return {
            success: false,
            message: `Não foi possível obter o preço de ${toCrypto}`,
          };
        }
        
        // Calculate how much of the target asset to buy
        // We use the original value in USDT to maintain accuracy
        const usdtValue = fromAmount * fromPrice;
        const amountToBuy = usdtValue / toPrice;
        
        // Buy the target asset with the USDT with explicit boolean conversion
        success = Boolean(buyAsset(toCrypto, toCryptoName, amountToBuy, toPrice));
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
