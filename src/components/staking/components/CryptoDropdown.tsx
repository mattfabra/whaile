
import React, { useState, RefObject, useEffect } from "react";
import { SearchInput } from "./SearchInput";
import { CryptoDropdownList } from "./CryptoDropdownList";

interface CryptoPrice {
  symbol: string;
  name?: string;
  price?: number;
  image?: string;
}

interface CryptoDropdownProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  showDropdown: boolean;
  setShowDropdown: (show: boolean) => void;
  dropdownRef: RefObject<HTMLDivElement>;
  isLoading: boolean;
  filteredCryptos: CryptoPrice[];
  onSelectCrypto: (symbol: string) => void;
  placeholder: string;
}

export const CryptoDropdown: React.FC<CryptoDropdownProps> = ({
  searchQuery,
  setSearchQuery,
  showDropdown,
  setShowDropdown,
  dropdownRef,
  isLoading,
  filteredCryptos,
  onSelectCrypto,
  placeholder
}) => {
  const [imageLoading, setImageLoading] = useState<Record<string, boolean>>({});

  // Handle image load events
  const handleImageLoad = (symbol: string) => {
    setImageLoading(prev => ({
      ...prev,
      [symbol]: false
    }));
  };

  const handleImageError = (symbol: string) => {
    setImageLoading(prev => ({
      ...prev,
      [symbol]: false
    }));
  };

  useEffect(() => {
    // Pre-mark all images as loading when filtered cryptos change
    if (filteredCryptos.length > 0) {
      const newImageLoading: Record<string, boolean> = {};
      filteredCryptos.forEach(crypto => {
        if (crypto.image) {
          newImageLoading[crypto.symbol] = true;
        }
      });
      setImageLoading(prev => ({
        ...prev,
        ...newImageLoading
      }));
    }
  }, [filteredCryptos]);

  return (
    <div ref={dropdownRef} className="relative">
      <div className="relative">
        <SearchInput
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={placeholder}
          className="mb-2"
        />
      </div>
      
      {showDropdown && (
        <div className="absolute z-10 mt-1 w-full bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
          <CryptoDropdownList
            isLoading={isLoading}
            filteredCryptos={filteredCryptos}
            onSelectCrypto={onSelectCrypto}
            imageLoading={imageLoading}
            handleImageLoad={handleImageLoad}
            handleImageError={handleImageError}
          />
        </div>
      )}
    </div>
  );
};
