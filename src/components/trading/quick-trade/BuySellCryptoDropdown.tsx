
import React, { useMemo } from "react";
import { CryptoDropdown } from "./CryptoDropdown";

interface BuySellCryptoDropdownProps {
  selectedCrypto: string;
  setSelectedCrypto: (symbol: string) => void;
  excludeSymbols?: string[];
}

const MAIN_CRYPTOS = [
  "BTC", "ETH", "USDT", "BNB", "XRP", "SOL", "ADA", "DOGE", "DOT", "MATIC", "AVAX", "LINK", "UNI", "LTC", "TRX", "XLM", "XMR", "ATOM", "AAVE", "SUI"
];

export const BuySellCryptoDropdown: React.FC<BuySellCryptoDropdownProps> = ({
  selectedCrypto,
  setSelectedCrypto,
  excludeSymbols = [],
}) => {
  // Memoize the whitelist to prevent unnecessary recalculations
  const whitelist = useMemo(() => {
    return MAIN_CRYPTOS.filter((s) => !excludeSymbols.includes(s));
  }, [excludeSymbols]);
  
  return (
    <CryptoDropdown
      value={selectedCrypto}
      onChange={setSelectedCrypto}
      excludeSymbols={excludeSymbols.length > 0 ? excludeSymbols : ["USDT"]}
      whitelist={whitelist}
    />
  );
};
