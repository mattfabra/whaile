
import { CryptoPrice } from "@/services/crypto/types";
import type { JupiterTokenInfo } from '@/services/solana/jupiterService';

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
  fromToken?: JupiterTokenInfo;
  toToken?: JupiterTokenInfo;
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
