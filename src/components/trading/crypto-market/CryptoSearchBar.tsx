import React, { useState, useRef, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Search, ChevronDown } from "lucide-react";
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
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter cryptocurrencies based on search
  const filteredCryptos = useMemo(() => {
    if (!search) return [];
    
    return prices
      .filter(crypto => 
        crypto.symbol.toLowerCase().includes(search.toLowerCase()) ||
        crypto.name.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => {
        // Prioritize exact symbol matches
        const aSymbolMatch = a.symbol.toLowerCase().startsWith(search.toLowerCase());
        const bSymbolMatch = b.symbol.toLowerCase().startsWith(search.toLowerCase());
        
        if (aSymbolMatch && !bSymbolMatch) return -1;
        if (!aSymbolMatch && bSymbolMatch) return 1;
        
        // Then prioritize name matches
        const aNameMatch = a.name.toLowerCase().startsWith(search.toLowerCase());
        const bNameMatch = b.name.toLowerCase().startsWith(search.toLowerCase());
        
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
        setIsOpen(false);
        setIsFocused(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Show dropdown when focused and has search or filtered results
  useEffect(() => {
    setIsOpen(isFocused && (search.length > 0 || filteredCryptos.length > 0));
  }, [isFocused, search, filteredCryptos.length]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const handleSelectCrypto = (crypto: CryptoPrice) => {
    onSelect(crypto);
    setSearch("");
    setIsOpen(false);
    setIsFocused(false);
    inputRef.current?.blur();
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  return (
    <div className="relative w-full dropdown-container" ref={dropdownRef}>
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

      {isOpen && (
        <div className="dropdown-content mt-2 max-h-80 overflow-y-auto">
          {search && filteredCryptos.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Nenhuma criptomoeda encontrada para "{search}"
            </div>
          ) : search ? (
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
          ) : (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Digite o nome ou símbolo de uma criptomoeda
            </div>
          )}
        </div>
      )}
    </div>
  );
};