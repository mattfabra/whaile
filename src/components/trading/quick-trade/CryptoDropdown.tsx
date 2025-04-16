
import React, { useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Loader2, Search } from "lucide-react";
import { CryptoPrice } from "@/services/crypto/types";

interface CryptoDropdownProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  showDropdown: boolean;
  setShowDropdown: (show: boolean) => void;
  dropdownRef: React.RefObject<HTMLDivElement>;
  isLoading: boolean;
  filteredCryptos: CryptoPrice[];
  onSelectCrypto: (symbol: string) => void;
  placeholder?: string;
  lastUpdate?: Date;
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
  placeholder = "Search",
  lastUpdate
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showDropdown && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showDropdown]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [setShowDropdown, dropdownRef]);

  return (
    <div
      ref={dropdownRef}
      className="relative" 
      style={{ 
        zIndex: 10000,
        position: 'relative'
      }}
    >
      <div className="flex items-center relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 pr-4 py-2 w-full bg-background border-input"
        />
      </div>

      {showDropdown && (
        <div 
          className="absolute w-full mt-1 bg-background border border-border rounded-md shadow-lg max-h-[250px] overflow-y-auto"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '100%',
            zIndex: 10000,
            backgroundColor: 'hsl(var(--background))',
            borderColor: 'hsl(var(--border))',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
          }}
        >
          {isLoading ? (
            <div className="flex items-center justify-center p-4">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground text-sm">Loading...</span>
            </div>
          ) : filteredCryptos.length > 0 ? (
            filteredCryptos.map((crypto, index) => (
              <div
                key={index}
                className="p-2 hover:bg-muted/50 cursor-pointer border-b border-border last:border-b-0"
                onClick={() => onSelectCrypto(crypto.symbol)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="ml-2">
                      <div className="text-sm font-medium">{crypto.name || crypto.symbol}</div>
                      <div className="text-xs text-muted-foreground">{crypto.symbol}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm">${crypto.price.toLocaleString()}</div>
                    <div
                      className={`text-xs ${
                        (crypto.change24h || 0) >= 0 ? "text-green-500" : "text-red-500"
                      }`}
                    >
                      {(crypto.change24h || 0) >= 0 ? "+" : ""}
                      {(crypto.change24h || 0).toFixed(2)}%
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-4 text-center text-muted-foreground text-sm">
              No cryptocurrencies found
            </div>
          )}
        </div>
      )}
    </div>
  );
};
