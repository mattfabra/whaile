
import React, { useState, useRef, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { ChevronDown } from "lucide-react";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { Skeleton } from "@/components/ui/skeleton";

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
          {selectedCrypto?.image ? (
            <div className="w-5 h-5 mr-2 relative">
              {imageLoading[value] !== false && (
                <div className="absolute inset-0">
                  <Skeleton className="w-5 h-5 rounded-full" />
                </div>
              )}
              <img
                src={selectedCrypto.image}
                alt={value}
                className="w-5 h-5 rounded-full object-contain"
                style={{ opacity: imageLoading[value] === false ? 1 : 0 }}
                onLoad={() => handleImageLoad(value)}
                onError={() => handleImageError(value)}
              />
            </div>
          ) : (
            <div className="w-5 h-5 mr-2 bg-muted rounded-full" />
          )}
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
                  <Skeleton className="w-6 h-6 rounded-full mr-2" />
                  <div className="space-y-1">
                    <Skeleton className="w-12 h-4" />
                    <Skeleton className="w-24 h-3" />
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
                onClick={() => {
                  onChange(crypto.symbol);
                  setOpen(false);
                  setSearch("");
                }}
              >
                <div className="w-6 h-6 mr-2 relative">
                  {!crypto.image || imageLoading[crypto.symbol] !== false ? (
                    <div className="absolute inset-0">
                      <Skeleton className="w-6 h-6 rounded-full" />
                    </div>
                  ) : null}
                  {crypto.image && (
                    <img
                      src={crypto.image}
                      alt={crypto.symbol}
                      className="w-6 h-6 rounded-full object-contain"
                      style={{ opacity: imageLoading[crypto.symbol] === false ? 1 : 0 }}
                      onLoad={() => handleImageLoad(crypto.symbol)}
                      onError={() => handleImageError(crypto.symbol)}
                    />
                  )}
                </div>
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

