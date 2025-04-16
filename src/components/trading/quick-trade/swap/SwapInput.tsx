
import { SwapAmountInput } from "./SwapAmountInput";
import { SwapCurrencySelector } from "./SwapCurrencySelector";
import type { CryptoPrice } from "@/services/crypto/types";
import type { RefObject } from "react";

interface SwapInputProps {
  label: string;
  showDropdown: boolean;
  setShowDropdown: (show: boolean) => void;
  dropdownRef: RefObject<HTMLDivElement>;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isLoading: boolean;
  filteredCryptos: CryptoPrice[];
  selectedCrypto: string;
  getCryptoName: (symbol: string) => string;
  prices: CryptoPrice[];
  onSelectCrypto: (symbol: string) => void;
  onChangeClick: () => void;
  amount: string;
  onAmountChange: (value: string) => void;
  calculatedValue?: string | null;
  showMaxButton?: boolean;
  onMaxClick?: () => void;
  lastUpdate?: Date;
  readOnly?: boolean;
}

export const SwapInput = ({
  label,
  showDropdown,
  setShowDropdown,
  dropdownRef,
  searchQuery,
  setSearchQuery,
  isLoading,
  filteredCryptos,
  selectedCrypto,
  getCryptoName,
  prices,
  onSelectCrypto,
  onChangeClick,
  amount,
  onAmountChange,
  calculatedValue,
  showMaxButton,
  onMaxClick,
  lastUpdate,
  readOnly
}: SwapInputProps) => {
  return (
    <div className="p-4 border border-border rounded-lg bg-card shadow-sm relative">
      <div className="mb-2 text-sm font-medium text-muted-foreground">{label}</div>
      
      <div className="flex items-center justify-between mb-2">
        <SwapCurrencySelector
          showDropdown={showDropdown}
          setShowDropdown={setShowDropdown}
          dropdownRef={dropdownRef}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isLoading={isLoading}
          filteredCryptos={filteredCryptos}
          selectedCrypto={selectedCrypto}
          getCryptoName={getCryptoName}
          prices={prices}
          onSelectCrypto={onSelectCrypto}
          onChangeClick={onChangeClick}
          lastUpdate={lastUpdate}
        />
      </div>
      
      <SwapAmountInput
        amount={amount}
        onAmountChange={onAmountChange}
        calculatedValue={calculatedValue}
        showMaxButton={showMaxButton}
        onMaxClick={onMaxClick}
        readOnly={readOnly}
        selectedCrypto={selectedCrypto}
      />
    </div>
  );
};
