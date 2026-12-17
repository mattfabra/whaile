
import { displayAssetTicker } from "@/lib/assetDisplay";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { ChevronDown } from "lucide-react";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { useJupiterTokenList } from "@/hooks/useJupiterTokenList";
import { useLanguage } from "@/contexts/LanguageContext";

interface CustomToken {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  logoURI?: string;
}

interface CryptoDropdownProps {
  value: string;
  onChange: (symbol: string) => void;
  excludeSymbols?: string[];
  whitelist?: string[];
  customTokens?: CustomToken[];
  /** When true, customTokens are merged with the Jupiter list instead of replacing it. */
  mergeCustomTokens?: boolean;
  placeholder?: string;
}

export const CryptoDropdown: React.FC<CryptoDropdownProps> = ({
  value,
  onChange,
  excludeSymbols = [],
  whitelist,
  customTokens,
  mergeCustomTokens = false,
  placeholder = "Select a cryptocurrency",
}) => {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { tokens, isLoading, getTokenBySymbol, ensureLoaded } = useJupiterTokenList(search, excludeSymbols);

  // Apply whitelist filter if provided; merge with customTokens so entries
  // missing from Jupiter's verified list (e.g. xStocks) still show up.
  const displayTokens = useMemo(() => {
    const lowerSearch = search.toLowerCase();
    const filterSearch = (t: CustomToken) =>
      !lowerSearch ||
      t.symbol.toLowerCase().includes(lowerSearch) ||
      t.name.toLowerCase().includes(lowerSearch);

    if (customTokens && customTokens.length > 0) {
      const excludeSet = new Set(excludeSymbols.map(s => s.toUpperCase()));

      if (mergeCustomTokens) {
        // Merge: start with Jupiter tokens, append customTokens not already present.
        const bySymbol = new Map<string, CustomToken>();
        for (const t of tokens) bySymbol.set(t.symbol.toUpperCase(), t);
        for (const t of customTokens) {
          const key = t.symbol.toUpperCase();
          if (excludeSet.has(key)) continue;
          if (bySymbol.has(key)) {
            const existing = bySymbol.get(key)!;
            bySymbol.set(key, { ...existing, logoURI: existing.logoURI || t.logoURI });
          } else {
            bySymbol.set(key, t);
          }
        }
        return Array.from(bySymbol.values()).filter(filterSearch);
      }

      // Replace mode (used by Ações tab)
      const bySymbol = new Map<string, CustomToken>();
      for (const t of customTokens) bySymbol.set(t.symbol.toUpperCase(), t);
      for (const t of tokens) {
        const key = t.symbol.toUpperCase();
        if (bySymbol.has(key)) {
          const existing = bySymbol.get(key)!;
          bySymbol.set(key, { ...existing, logoURI: existing.logoURI || t.logoURI });
        }
      }
      return Array.from(bySymbol.values()).filter(filterSearch);
    }
    if (!whitelist || whitelist.length === 0) return tokens;
    const wlSet = new Set(whitelist.map(s => s.toUpperCase()));
    return tokens.filter(t => wlSet.has(t.symbol.toUpperCase()));
  }, [tokens, whitelist, customTokens, mergeCustomTokens, excludeSymbols, search]);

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

  const selectedToken = useMemo(() => {
    const custom = customTokens?.find(
      (token) => token.symbol.toUpperCase() === value.toUpperCase(),
    );
    return custom || getTokenBySymbol(value);
  }, [customTokens, getTokenBySymbol, value]);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        className="w-full flex justify-between items-center bg-background border rounded px-3 py-2"
        onClick={() => {
          ensureLoaded();
          setOpen((o) => !o);
        }}
      >
        <div className="flex items-center">
          <CryptoLogo 
            symbol={value || ""} 
            image={selectedToken?.logoURI} 
            size="sm"
            className="mr-2"
          />
          <span>{selectedToken ? `${selectedToken.name} (${displayAssetTicker(selectedToken.symbol)})` : (displayAssetTicker(value) || placeholder)}</span>

        </div>
        <ChevronDown className="h-4 w-4 ml-2" />
      </button>
      
      {open && (
        <div className="absolute z-50 mt-2 w-full rounded bg-popover shadow-lg border max-h-64 overflow-auto">
          <div className="p-2">
            <Input
              placeholder={t("common.searchToken")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="mb-2"
              autoFocus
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
          ) : displayTokens.length === 0 ? (
            <div className="p-2 text-center text-sm text-muted-foreground">
              {t("common.noTokenFound")}
            </div>
          ) : (
            displayTokens.map((token) => (
              <div
                key={token.address}
                className="flex items-center px-4 py-2 hover:bg-accent cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(token.symbol);
                  setOpen(false);
                  setSearch("");
                }}
              >
                <CryptoLogo 
                  symbol={token.symbol} 
                  image={token.logoURI} 
                  size="sm"
                  className="mr-2"
                />
                <div>
                  <div className="font-medium mr-2">{displayAssetTicker(token.symbol)}</div>
                  <div className="text-xs text-muted-foreground">
                    {token.name}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
