
import { useCallback } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { TradeDetails, TradeResult } from "../types";
import { useSwapExecution } from "./useSwapExecution";
import { validateTradeParameters, validateTradeBalance } from "./utils/tradeValidation";
import { toast } from "sonner";

export const useTradeActions = () => {
  const { buyAsset, sellAsset } = useWallet();
  const { executeSwap } = useSwapExecution();
  
  const executeTrade = useCallback(async (tradeDetails: TradeDetails): Promise<TradeResult> => {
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
      
      // Validate trade parameters
      const paramValidation = validateTradeParameters(fromCrypto, fromAmount, price);
      if (!paramValidation.isValid) {
        return {
          success: false,
          message: paramValidation.message || "Invalid trade parameters",
        };
      }
      
      let success = false;
      
      if (type === "BUY") {
        if (fromCrypto.toUpperCase() !== "USDT") {
          return {
            success: false,
            message: "Compras só podem ser realizadas com USDT",
          };
        }
        
        success = Boolean(buyAsset(toCrypto, tradeDetails.toCryptoName || toCrypto, toAmount, price));
      } 
      else if (type === "SELL") {
        if (toCrypto.toUpperCase() !== "USDT") {
          return {
            success: false,
            message: "Vendas só podem ser convertidas para USDT",
          };
        }
        
        success = Boolean(sellAsset(fromCrypto, fromAmount, price));
      } 
      else if (type === "SWAP") {
        success = await executeSwap({
          fromCrypto,
          toCrypto,
          fromAmount,
          toAmount,
          price,
          fromCryptoName: tradeDetails.fromCryptoName,
          toCryptoName: tradeDetails.toCryptoName
        });
      }
      
      if (success) {
        return {
          success: true,
          message: "Operação realizada com sucesso",
        };
      }
      
      return {
        success: false,
        message: "Falha ao processar a operação. Tente novamente.",
      };
      
    } catch (error) {
      console.error("Trade execution error:", error);
      return {
        success: false,
        message: "Erro ao executar a transação",
        errorDetails: error instanceof Error ? error.message : "Erro desconhecido",
      };
    }
  }, [buyAsset, sellAsset, executeSwap]);
  
  return { executeTrade };
};
