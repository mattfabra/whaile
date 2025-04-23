
import React from "react";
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
  // Remover da lista os excluidos e garantir ordem preferencial das principais
  const whitelist = MAIN_CRYPTOS.filter((s) => !excludeSymbols.includes(s));
  return (
    <CryptoDropdown
      value={selectedCrypto}
      onChange={setSelectedCrypto}
      excludeSymbols={excludeSymbols.length > 0 ? excludeSymbols : ["USDT"]}
      // O CryptoDropdown já faz o filtro e ordenação via busca, mas a MAIN_CRYPTOS força preferência
      whitelist={whitelist}
    />
  );
};
