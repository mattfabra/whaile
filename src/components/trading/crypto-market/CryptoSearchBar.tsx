import React, { useState, useRef, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { formatDecimal } from "@/lib/utils";
import type { CryptoPrice } from "@/services/crypto/types";

interface CryptoSearchBarProps {
  prices: CryptoPrice[];
  onSelect: (crypto: CryptoPrice) => void;
  placeholder?: string;
}

export const CryptoSearchBar: React.FC<CryptoSearchBarProps> = ({
  prices,
  onSelect,
  placeholder = "Pesquise a criptomoeda que deseja operar..."
}) => {
  const [search, setSearch] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter cryptocurrencies based on search
  const filteredCryptos = useMemo(() => {
    if (!search.trim()) return [];
    
    const query = search.toLowerCase().trim();
    return prices
      .filter(crypto => 
        crypto.symbol.toLowerCase().includes(query) ||
        crypto.name.toLowerCase().includes(query)
      )
      .sort((a, b) => {
        // Prioritize exact symbol matches
        const aSymbolMatch = a.symbol.toLowerCase().startsWith(query);
        const bSymbolMatch = b.symbol.toLowerCase().startsWith(query);
        
        if (aSymbolMatch && !bSymbolMatch) return -1;
        if (!aSymbolMatch && bSymbolMatch) return 1;
        
        // Then prioritize name matches
        const aNameMatch = a.name.toLowerCase().startsWith(query);
        const bNameMatch = b.name.toLowerCase().startsWith(query);
        
        if (aNameMatch && !bNameMatch) return -1;
        if (!aNameMatch && bNameMatch) return 1;
        
        // Finally sort by market cap (highest first)
        return b.marketCap - a.marketCap;
      })
      .slice(0, 8); // Limit to 8 results
  }, [prices, search]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsFocused(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const handleSelectCrypto = (crypto: CryptoPrice) => {
    onSelect(crypto);
    setSearch("");
    setIsFocused(false);
    inputRef.current?.blur();
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  // Simple logic for showing dropdown
  const shouldShowDropdown = isFocused && search.trim().length > 0;
  const hasResults = filteredCryptos.length > 0;

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={search}
          onChange={handleInputChange}
          onFocus={handleFocus}
          className="pl-9 pr-4 bg-background border-border"
        />
      </div>

      <div 
        className={`absolute z-50 w-full mt-2 bg-popover border rounded-md shadow-md transition-all duration-200 ${
          shouldShowDropdown ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
      >
        <div className="max-h-80 overflow-y-auto">
          {!hasResults ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Nenhuma criptomoeda encontrada para "{search}"
            </div>
          ) : (
            <div className="py-2">
              <div className="px-3 py-2 text-xs font-medium text-muted-foreground border-b border-border">
                Resultados da pesquisa
              </div>
              {filteredCryptos.map((crypto) => (
                <div
                  key={crypto.symbol}
                  className="flex items-center justify-between px-4 py-3 hover:bg-accent/50 cursor-pointer transition-colors"
                  onClick={() => handleSelectCrypto(crypto)}
                >
                  <div className="flex items-center space-x-3">
                    <CryptoLogo 
                      symbol={crypto.symbol} 
                      image={crypto.image} 
                      size="sm" 
                    />
                    <div>
                      <div className="font-medium text-sm">
                        {crypto.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {crypto.symbol}
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-sm font-medium">
                      ${formatDecimal(crypto.price, 2)}
                    </div>
                    <div className={`text-xs font-medium ${
                      crypto.change24h >= 0 ? 'text-success' : 'text-destructive'
                    }`}>
                      {crypto.change24h >= 0 ? '+' : ''}{formatDecimal(crypto.change24h, 2)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};