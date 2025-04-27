
import { TradeDetails, TradeResult } from "../../types";

export interface TradeValidationResult {
  isValid: boolean;
  message?: string;
}

export interface TradeExecutionProps {
  fromCrypto: string;
  toCrypto: string;
  fromAmount: number;
  toAmount: number;
  price: number;
  fromCryptoName?: string;
  toCryptoName?: string;
}
