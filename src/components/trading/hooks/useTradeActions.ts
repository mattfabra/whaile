
import { useState } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { TradeDetails, TradeResult } from "../types";

export const useTradeActions = () => {
  const { 
    assets, 
    buyAsset, 
    sellAsset, 
    addAssetDirectly 
  } = useWallet();
  const { prices } = useCryptoPrices();
  
  // Wrapper function for buyAsset that returns a boolean result
  const buyAssetWrapper = (symbol: string, name: string, amount: number, price: number): boolean => {
    try {
      buyAsset(symbol, name, amount, price);
      return true;
    } catch (error) {
      console.error("Error buying asset:", error);
      return false;
    }
  };
  
  // Wrapper function for sellAsset that returns a boolean result
  const sellAssetWrapper = (symbol: string, amount: number, price: number): boolean => {
    try {
      sellAsset(symbol, amount, price);
      return true;
    } catch (error) {
      console.error("Error selling asset:", error);
      return false;
    }
  };
  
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
        success = buyAssetWrapper(toCrypto, toCryptoName, toAmount, price);
      } else if (type === "SELL") {
        // SELL - pay in the source crypto, receive USDT
        success = sellAssetWrapper(fromCrypto, fromAmount, price);
      } else if (type === "SWAP") {
        // SWAP - first sell the source crypto for its equivalent in USDT
        const sellSuccess = sellAssetWrapper(fromCrypto, fromAmount, 
          prices.find(p => p.symbol.toUpperCase() === fromCrypto.toUpperCase())?.price || 0);
        
        // Then buy the target crypto with the USDT value
        if (sellSuccess) {
          success = buyAssetWrapper(toCrypto, toCryptoName, toAmount, 
            prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase())?.price || 0);
        }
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
