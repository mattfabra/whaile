
import React, { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { ChevronDown } from "lucide-react";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

interface CryptoDropdownProps {
  value: string;
  onChange: (symbol: string) => void;
  excludeSymbols?: string[];
}

export const CryptoDropdown: React.FC<CryptoDropdownProps> = ({
  value,
  onChange,
  excludeSymbols = [],
}) => {
  const { prices } = useCryptoPrices();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Ensure prices is an array before filtering
  const safeFilteredPrices = Array.isArray(prices) ? prices.filter(
    (crypto) =>
      !excludeSymbols.includes(crypto.symbol.toUpperCase()) &&
      (
        crypto.symbol.toLowerCase().includes(search.toLowerCase()) ||
        crypto.name.toLowerCase().includes(search.toLowerCase())
      )
  ) : [];

  // Fechar dropdown no clique fora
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

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        className="w-full flex justify-between items-center bg-background border rounded px-3 py-2"
        onClick={() => setOpen((o) => !o)}
      >
        <span>{value}</span>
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
          {safeFilteredPrices.length === 0 ? (
            <div className="p-2 text-center text-muted-foreground text-sm">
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
                {crypto.image && (
                  <img
                    src={crypto.image}
                    alt={crypto.symbol}
                    className="w-5 h-5 mr-2 rounded-full"
                  />
                )}
                <span className="font-medium mr-2">{crypto.symbol}</span>
                <span className="text-xs text-muted-foreground">
                  {crypto.name}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
