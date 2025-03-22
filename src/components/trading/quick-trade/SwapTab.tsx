
import { useState, useRef, useMemo } from "react";
import { CryptoDropdown } from "./CryptoDropdown";
import { CryptoDisplay } from "./CryptoDisplay";
import { AmountInput } from "./AmountInput";
import { SwapAction } from "./SwapAction";
import { CryptoPrice } from "@/services/crypto/types";

interface SwapTabProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  targetSearchQuery: string;
  setTargetSearchQuery: (query: string) => void;
  showDropdown: boolean;
  setShowDropdown: (show: boolean) => void;
  showTargetDropdown: boolean;
  setShowTargetDropdown: (show: boolean) => void;
  filteredCryptos: CryptoPrice[];
  filteredTargetCryptos: CryptoPrice[];
  isLoading: boolean;
  selectedCrypto: string;
  setSelectedCrypto: (symbol: string) => void;
  targetCrypto: string;
  setTargetCrypto: (symbol: string) => void;
  amount: string;
  setAmount: (amount: string) => void;
  handleSwapDirection: () => void;
  setTradeType: (type: "buy" | "sell" | "swap") => void;
  setShowConfirm: (show: boolean) => void;
  prices: CryptoPrice[];
  getCryptoName: (symbol: string) => string;
}

export const SwapTab: React.FC<SwapTabProps> = ({
  searchQuery,
  setSearchQuery,
  targetSearchQuery,
  setTargetSearchQuery,
  showDropdown,
  setShowDropdown,
  showTargetDropdown,
  setShowTargetDropdown,
  filteredCryptos,
  filteredTargetCryptos,
  isLoading,
  selectedCrypto,
  setSelectedCrypto,
  targetCrypto,
  setTargetCrypto,
  amount,
  setAmount,
  handleSwapDirection,
  setTradeType,
  setShowConfirm,
  prices,
  getCryptoName
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const targetDropdownRef = useRef<HTMLDivElement>(null);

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

  const estimatedTargetAmount = useMemo(() => {
    if (!selectedCrypto || !targetCrypto || !amount || isNaN(parseFloat(amount))) return null;
    
    const sourcePrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    const targetPrice = prices.find(c => c.symbol === targetCrypto)?.price || 0;
    
    if (targetPrice === 0) return null;
    
    const numAmount = parseFloat(amount);
    const value = numAmount * sourcePrice / targetPrice;
    
    return value > 0 ? value.toFixed(6) : null;
  }, [selectedCrypto, targetCrypto, amount, prices]);

  return (
    <div className="space-y-4">
      <CryptoDropdown
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        showDropdown={showDropdown}
        setShowDropdown={setShowDropdown}
        dropdownRef={dropdownRef}
        isLoading={isLoading}
        filteredCryptos={filteredCryptos}
        onSelectCrypto={setSelectedCrypto}
        placeholder="From (Token)"
      />

      <CryptoDisplay 
        selectedCrypto={selectedCrypto}
        getCryptoName={getCryptoName}
        prices={prices}
        placeholderText="Select from token"
      />

      <SwapAction 
        selectedCrypto={selectedCrypto}
        targetCrypto={targetCrypto}
        amount={amount}
        handleSwap={() => {
          setTradeType("swap");
          setShowConfirm(true);
        }}
        handleSwapDirection={handleSwapDirection}
      />

      <CryptoDropdown
        searchQuery={targetSearchQuery}
        setSearchQuery={setTargetSearchQuery}
        showDropdown={showTargetDropdown}
        setShowDropdown={setShowTargetDropdown}
        dropdownRef={targetDropdownRef}
        isLoading={isLoading}
        filteredCryptos={filteredTargetCryptos}
        onSelectCrypto={setTargetCrypto}
        placeholder="To (Token)"
      />

      <CryptoDisplay 
        selectedCrypto={targetCrypto}
        getCryptoName={getCryptoName}
        prices={prices}
        placeholderText="Select to token"
      />

      <AmountInput 
        amount={amount}
        setAmount={setAmount}
        calculatedValue={calculatedValue}
        estimatedTargetAmount={estimatedTargetAmount}
        targetCrypto={targetCrypto}
      />
    </div>
  );
};
