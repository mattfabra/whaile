
import React, { useState, useRef, useEffect, useMemo } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ChevronDown } from "lucide-react";
import { useJupiterTokenList, JupiterTokenDisplay } from "@/hooks/useJupiterTokenList";
import { CryptoLogo } from "@/components/common/CryptoLogo";

interface SwapCryptoSelectorProps {
  label: string;
  value: string;
  onChange: (symbol: string) => void;
  excludeSymbols?: string[];
}

export const SwapCryptoSelector: React.FC<SwapCryptoSelectorProps> = ({
  label,
  value,
  onChange,
  excludeSymbols = [],
}) => {
  const { tokens, isLoading, filterTokens } = useJupiterTokenList();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const placeholder = label === "De:" ? "Selecione moeda para vender" : "Selecione moeda para receber";

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredTokens = useMemo(
    () => filterTokens(search, excludeSymbols),
    [filterTokens, search, excludeSymbols]
  );

  const selectedToken = useMemo(
    () => tokens.find(t => t.symbol.toUpperCase() === value.toUpperCase() || t.displaySymbol.toUpperCase() === value.toUpperCase()),
    [tokens, value]
  );

  return (
    <div>
      <Label>{label}</Label>
      <div className="relative w-full" ref={dropdownRef}>
        <button
          type="button"
          className="w-full flex justify-between items-center bg-background border rounded px-3 py-2"
          onClick={() => setOpen(o => !o)}
        >
          <div className="flex items-center">
            <CryptoLogo
              symbol={selectedToken?.displaySymbol || value || ""}
              image={selectedToken?.image}
              size="sm"
              className="mr-2"
            />
            <span>{selectedToken ? `${selectedToken.displaySymbol} — ${selectedToken.name}` : (value || placeholder)}</span>
          </div>
          <ChevronDown className="h-4 w-4 ml-2" />
        </button>

        {open && (
          <div className="absolute z-50 mt-2 w-full rounded bg-popover shadow-lg border max-h-64 overflow-auto">
            <div className="p-2">
              <Input
                placeholder="Buscar token..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="mb-2"
              />
            </div>

            {isLoading ? (
              <div className="space-y-2 p-2">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="flex items-center p-2">
                    <div className="w-6 h-6 bg-muted animate-pulse rounded-full mr-2" />
                    <div className="space-y-1">
                      <div className="w-12 h-4 bg-muted animate-pulse rounded" />
                      <div className="w-24 h-3 bg-muted animate-pulse rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredTokens.length === 0 ? (
              <div className="p-2 text-center text-sm text-muted-foreground">
                Nenhum token encontrado
              </div>
            ) : (
              filteredTokens.map(token => (
                <div
                  key={token.address}
                  className="flex items-center px-4 py-2 hover:bg-accent cursor-pointer"
                  onClick={e => {
                    e.stopPropagation();
                    onChange(token.symbol);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  <CryptoLogo
                    symbol={token.displaySymbol}
                    image={token.image}
                    size="sm"
                    className="mr-2"
                  />
                  <div>
                    <div className="font-medium">{token.displaySymbol}</div>
                    <div className="text-xs text-muted-foreground">{token.name}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
