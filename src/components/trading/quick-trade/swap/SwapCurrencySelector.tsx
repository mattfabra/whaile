
import { CryptoDropdown } from "../CryptoDropdown";
import { CryptoDisplay } from "../CryptoDisplay";
import { CryptoPrice } from "@/services/crypto/types";
import { RefObject } from "react";

interface SwapCurrencySelectorProps {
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
  lastUpdate?: Date;
}

export const SwapCurrencySelector = ({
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
  lastUpdate
}: SwapCurrencySelectorProps) => {
  return (
    <div className="w-3/4 relative">
      {showDropdown ? (
        <div 
          className="relative" 
          style={{ 
            zIndex: 9999,
            position: 'relative' 
          }}
        >
          <CryptoDropdown
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            showDropdown={showDropdown}
            setShowDropdown={setShowDropdown}
            dropdownRef={dropdownRef}
            isLoading={isLoading}
            filteredCryptos={filteredCryptos}
            onSelectCrypto={onSelectCrypto}
            placeholder="Select currency"
            lastUpdate={lastUpdate}
          />
        </div>
      ) : (
        <CryptoDisplay 
          selectedCrypto={selectedCrypto}
          getCryptoName={getCryptoName}
          prices={prices}
          placeholderText="Select currency"
          onChangeClick={onChangeClick}
          lastUpdate={lastUpdate}
        />
      )}
    </div>
  );
};
