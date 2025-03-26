
import { useState, useRef, useMemo, useEffect } from "react";
import { CryptoDropdown } from "./CryptoDropdown";
import { CryptoDisplay } from "./CryptoDisplay";
import { AmountInput } from "./AmountInput";
import { TradingActions } from "./TradingActions";
import { CryptoPrice } from "@/services/crypto/types";

interface TradingTabProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  showDropdown: boolean;
  setShowDropdown: (show: boolean) => void;
  filteredCryptos: CryptoPrice[];
  isLoading: boolean;
  selectedCrypto: string;
  setSelectedCrypto: (symbol: string) => void;
  amount: string;
  setAmount: (amount: string) => void;
  setTradeType: (type: "buy" | "sell" | "swap") => void;
  setShowConfirm: (show: boolean) => void;
  prices: CryptoPrice[];
  getCryptoName: (symbol: string) => string;
}

export const TradingTab: React.FC<TradingTabProps> = ({
  searchQuery,
  setSearchQuery,
  showDropdown,
  setShowDropdown,
  filteredCryptos,
  isLoading,
  selectedCrypto,
  setSelectedCrypto,
  amount,
  setAmount,
  setTradeType,
  setShowConfirm,
  prices,
  getCryptoName
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Atualizar a consulta de pesquisa quando a criptomoeda selecionada muda
  useEffect(() => {
    if (selectedCrypto) {
      setSearchQuery(selectedCrypto);
    }
  }, [selectedCrypto, setSearchQuery]);

  const handleSelectCrypto = (symbol: string) => {
    setSelectedCrypto(symbol);
    setShowDropdown(false);
  };
  
  const calculatedValue = useMemo(() => {
    if (!selectedCrypto || !amount || isNaN(parseFloat(amount))) return null;
    
    const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    const numAmount = parseFloat(amount);
    const value = numAmount * selectedPrice;
    
    return value > 0 ? value.toLocaleString('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2 
    }) : null;
  }, [selectedCrypto, amount, prices]);

  // Manipulador para permitir a alteração da criptomoeda selecionada
  const handleChangeCrypto = () => {
    // Limpar a consulta de pesquisa para mostrar todas as opções
    setSearchQuery("");
    setShowDropdown(true);
  };

  return (
    <div className="space-y-4">
      {showDropdown ? (
        <CryptoDropdown
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          showDropdown={showDropdown}
          setShowDropdown={setShowDropdown}
          dropdownRef={dropdownRef}
          isLoading={isLoading}
          filteredCryptos={filteredCryptos}
          onSelectCrypto={handleSelectCrypto}
          placeholder="Search for any cryptocurrency..."
        />
      ) : (
        <CryptoDisplay 
          selectedCrypto={selectedCrypto}
          getCryptoName={getCryptoName}
          prices={prices}
          placeholderText="Select a cryptocurrency"
          onChangeClick={handleChangeCrypto}
        />
      )}

      <AmountInput 
        amount={amount}
        setAmount={setAmount}
        calculatedValue={calculatedValue}
      />

      <TradingActions 
        selectedCrypto={selectedCrypto}
        amount={amount}
        onBuy={() => {
          setTradeType("buy");
          setShowConfirm(true);
        }}
        onSell={() => {
          setTradeType("sell");
          setShowConfirm(true);
        }}
      />
    </div>
  );
};
