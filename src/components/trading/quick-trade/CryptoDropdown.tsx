
import React, { useState, useRef, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { ChevronDown } from "lucide-react";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { CryptoLogo } from "@/components/common/CryptoLogo";

interface CryptoDropdownProps {
  value: string;
  onChange: (symbol: string) => void;
  excludeSymbols?: string[];
  whitelist?: string[];
  placeholder?: string; // Add placeholder prop
}

export const CryptoDropdown: React.FC<CryptoDropdownProps & { whitelist?: string[] }> = ({
  value,
  onChange,
  excludeSymbols = [],
  whitelist,
  placeholder = "Select a cryptocurrency", // Add default value
}) => {
  const { prices, isLoading } = useCryptoPrices();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Memoize sorted prices to prevent unnecessary re-sorting
  const sortedPrices = useMemo(() => {
    let sorted = Array.isArray(prices) ? [...prices] : [];
    
    if (whitelist && whitelist.length > 0) {
      sorted.sort((a, b) => {
        const aP = whitelist.indexOf(a.symbol.toUpperCase());
        const bP = whitelist.indexOf(b.symbol.toUpperCase());
        if (aP === -1 && bP === -1) return 0;
        if (aP === -1) return 1;
        if (bP === -1) return -1;
        return aP - bP;
      });
    }
    
    return sorted;
  }, [prices, whitelist]);

  // Apply filters (excludeSymbols and search) - also memoized
  const safeFilteredPrices = useMemo(() => {
    return sortedPrices.filter(
      (crypto) =>
        !excludeSymbols.includes(crypto.symbol.toUpperCase()) &&
        (
          crypto.symbol.toLowerCase().includes(search.toLowerCase()) ||
          crypto.name.toLowerCase().includes(search.toLowerCase())
        )
    );
  }, [sortedPrices, excludeSymbols, search]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Find currently selected crypto to display
  const selectedCrypto = useMemo(() => 
    sortedPrices.find(crypto => crypto.symbol === value),
    [sortedPrices, value]
  );

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        className="w-full flex justify-between items-center bg-background border rounded px-3 py-2"
        onClick={() => setOpen((o) => !o)}
      >
        <div className="flex items-center">
          <CryptoLogo 
            symbol={value || ""} 
            image={selectedCrypto?.image} 
            size="sm"
            className="mr-2"
          />
          <span>{value || placeholder}</span>
        </div>
        <ChevronDown className="h-4 w-4 ml-2" />
      </button>
      
      {open && (
        <div className="absolute z-50 mt-2 w-full rounded bg-popover shadow-lg border max-h-64 overflow-auto">
          <div className="p-2">
            <Input
              placeholder="Buscar moeda..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="mb-2"
            />
          </div>
          
          {isLoading ? (
            <div className="space-y-2 p-2">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="flex items-center p-2">
                  <CryptoLogo symbol={`Crypto${i}`} size="sm" className="mr-2" />
                  <div className="space-y-1">
                    <div className="w-12 h-4 bg-muted animate-pulse rounded"></div>
                    <div className="w-24 h-3 bg-muted animate-pulse rounded"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : safeFilteredPrices.length === 0 ? (
            <div className="p-2 text-center text-sm text-muted-foreground">
              Nenhuma cripto encontrada
            </div>
          ) : (
            safeFilteredPrices.map((crypto) => (
              <div
                key={crypto.symbol}
                className="flex items-center px-4 py-2 hover:bg-accent cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(crypto.symbol);
                  setOpen(false);
                  setSearch("");
                }}
              >
                <CryptoLogo 
                  symbol={crypto.symbol} 
                  image={crypto.image} 
                  size="sm"
                  className="mr-2"
                />
                <div>
                  <div className="font-medium mr-2">{crypto.symbol}</div>
                  <div className="text-xs text-muted-foreground">
                    {crypto.name}
                  </div>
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
