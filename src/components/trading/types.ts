
import { CryptoPrice } from "@/services/crypto/types";

export type TradeType = "BUY" | "SELL" | "SWAP";

export interface TradeDetails {
  type: TradeType;
  fromCrypto: string;
  toCrypto: string;
  fromAmount: number;
  toAmount: number;
  price: number;
  fee: number;
  availableBalance: number;
  fromCryptoName?: string;
  toCryptoName?: string;
  /** Jupiter price impact as a fraction (0.01 = 1%). Null when route does not report it (e.g. Titan-only). */
  priceImpact?: number | null;
  /** Market value of input/output in USD, when known. */
  inputPriceUsd?: number;
  outputPriceUsd?: number;
  /** Jupiter fee in basis points, when the route reports it (Swap V2). */
  jupiterFeeBps?: number;
}

export interface TradeResult {
  success: boolean;
  message: string;
  errorDetails?: string;
}

export interface TradeFormProps {
  onConfirm: (details: TradeDetails) => void;
}

export interface PriceInfoProps {
  fromCrypto: string;
  toCrypto: string;
  amount: number;
  prices: CryptoPrice[];
  type: TradeType;
  isLoading?: boolean;
}

export interface CryptoBalanceInfo {
  symbol: string;
  name: string;
  balance: number;
  price: number;
}
