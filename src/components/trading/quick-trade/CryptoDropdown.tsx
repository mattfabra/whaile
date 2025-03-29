
import React, { useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CryptoPrice } from "@/services/crypto/types";
import { SearchIcon } from "lucide-react";
import { FavoriteButton } from "./FavoriteButton";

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
  placeholder = "Search for any cryptocurrency...",
  lastUpdate
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // Focar no input quando o dropdown é exibido
  useEffect(() => {
    if (showDropdown && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showDropdown]);

  // Fechar dropdown ao clicar fora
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
  }, [dropdownRef, setShowDropdown]);

  return (
    <div ref={dropdownRef} className="relative w-full">
      <div className="relative">
        <SearchIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 pr-4 h-10"
        />
      </div>

      <div className="mt-2 border rounded-md p-1 bg-background">
        <ScrollArea className="h-52">
          {isLoading ? (
            <div className="p-4 text-center text-muted-foreground">
              Loading cryptocurrencies...
            </div>
          ) : filteredCryptos.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              No cryptocurrencies found
            </div>
          ) : (
            <div className="space-y-1">
              {filteredCryptos.map((crypto) => (
                <div
                  key={crypto.symbol}
                  className="flex items-center justify-between p-2 hover:bg-muted rounded cursor-pointer"
                  onClick={() => onSelectCrypto(crypto.symbol)}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{crypto.symbol}</span>
                    <span className="text-sm text-muted-foreground">{crypto.name}</span>
                    <FavoriteButton symbol={crypto.symbol} />
                  </div>
                  <div className="text-right">
                    <div className="font-medium">${crypto.price.toLocaleString()}</div>
                    <div className={`text-xs ${crypto.change24h >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {crypto.change24h >= 0 ? '+' : ''}{crypto.change24h.toFixed(2)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
};
