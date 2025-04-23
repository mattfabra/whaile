
import React, { RefObject } from "react";
import { Input } from "@/components/ui/input";
import { Loader2, Search } from "lucide-react";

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
  return (
    <div ref={dropdownRef} className="relative">
      <div className="relative">
        <Input
          className="pr-10"
          placeholder={placeholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setShowDropdown(true)}
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <Search className="h-4 w-4 text-muted-foreground" />
        </div>
      </div>
      
      {showDropdown && (
        <div className="absolute z-10 mt-1 w-full bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
          {isLoading ? (
            <div className="p-4 text-center">
              <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground mt-2">Carregando...</p>
            </div>
          ) : filteredCryptos.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Nenhum ativo encontrado
            </div>
          ) : (
            filteredCryptos.map((crypto) => (
              <div
                key={crypto.symbol}
                className="flex items-center p-3 hover:bg-muted cursor-pointer"
                onClick={() => onSelectCrypto(crypto.symbol)}
              >
                {crypto.image && (
                  <img
                    src={crypto.image}
                    alt={crypto.symbol}
                    className="w-6 h-6 mr-2 rounded-full"
                  />
                )}
                <div>
                  <div className="font-medium">{crypto.symbol}</div>
                  {crypto.name && (
                    <div className="text-xs text-muted-foreground">{crypto.name}</div>
                  )}
                </div>
                {crypto.price && (
                  <div className="ml-auto text-right">
                    <div className="text-sm">${crypto.price.toLocaleString()}</div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
