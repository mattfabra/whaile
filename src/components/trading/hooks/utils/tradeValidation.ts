
import { Asset } from "@/types/wallet";
import { TradeValidationResult } from "../types/tradeTypes";

export const validateTradeBalance = (
  assets: Asset[],
  symbol: string,
  amount: number
): TradeValidationResult => {
  const fromAsset = assets.find(a => a.symbol.toUpperCase() === symbol.toUpperCase());
  
  if (!fromAsset || fromAsset.amount < amount) {
    return {
      isValid: false,
      message: `Saldo insuficiente de ${symbol}`,
    };
  }
  
  return { isValid: true };
};

export const validateTradeParameters = (
  symbol: string,
  amount: number,
  price: number
): TradeValidationResult => {
  if (!symbol || amount <= 0 || price <= 0) {
    return {
      isValid: false,
      message: "Parâmetros inválidos para a operação"
    };
  }
  
  return { isValid: true };
};
