import React, { useState, useRef, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import type { CryptoPrice } from "@/services/crypto/types";

interface CryptoSearchBarProps {
  prices: CryptoPrice[];
  onSelect: (crypto: CryptoPrice) => void;
  placeholder?: string;
}

export const CryptoSearchBar: React.FC<CryptoSearchBarProps> = ({
  prices,
  onSelect,
  placeholder = "Pesquise qualquer moeda"
}) => {
  const { rate } = useUsdBrlRate();
  const [search, setSearch] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dropdownLayout, setDropdownLayout] = useState({ maxHeight: 320 });
  const [keyboardSpace, setKeyboardSpace] = useState(0);

  useEffect(() => {
    if (!isFocused) { setKeyboardSpace(0); return; }
    const viewport = window.visualViewport;
    let frame = 0;
    const measure = () => {
      const input = inputRef.current;
      if (!input) return;
      let bounds = input.getBoundingClientRect();
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const keyboardOpen = !!viewport && window.innerHeight - viewport.height > 100;
      setKeyboardSpace(keyboardOpen ? window.innerHeight : 0);
      if (keyboardOpen && Math.abs(bounds.top - top - 12) > 2) {
        let scroller = input.parentElement;
        while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
        if (scroller) scroller.scrollTop += bounds.top - top - 12;
        else window.scrollBy({ top: bounds.top - top - 12, behavior: "instant" });
        bounds = input.getBoundingClientRect();
      }
      const maxHeight = Math.min(320, Math.max(0, bottom - bounds.bottom - 16));
      setDropdownLayout(previous => previous.maxHeight === maxHeight ? previous : { maxHeight });
    };
    const update = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    measure();
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    const observer = new ResizeObserver(update);
    if (inputRef.current) observer.observe(inputRef.current);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [isFocused, keyboardSpace]);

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
        return (Number(b.marketCap) || 0) - (Number(a.marketCap) || 0);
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

  const formatPrice = (usd: number) => {
    const value = rate ? usd * rate : usd;
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: rate ? "BRL" : "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: value > 0 && value < 1 ? 6 : 2,
    });
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  // Simple logic for showing dropdown
  const shouldShowDropdown = isFocused && search.trim().length > 0;
  const hasResults = filteredCryptos.length > 0;

  return (
    <>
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
        className={`absolute top-full mt-2 z-50 w-full bg-popover border rounded-md shadow-md transition-opacity duration-200 ${
          shouldShowDropdown ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
      >
        <div className="overflow-y-auto overscroll-contain touch-pan-y" style={{ maxHeight: dropdownLayout.maxHeight, WebkitOverflowScrolling: "touch" }}>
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
                <Button
                  type="button"
                  variant="ghost"
                  key={crypto.symbol}
                  className="flex h-auto w-full items-center justify-between gap-2 rounded-none px-4 py-3 text-left whitespace-normal"
                  onClick={() => handleSelectCrypto(crypto)}
                >
                  <div className="flex items-center space-x-3">
                    <CryptoLogo 
                      symbol={crypto.symbol} 
                      image={crypto.image} 
                      size="sm" 
                    />
                    <div className="min-w-0">
                      <div className="font-medium text-sm">
                        {crypto.name} <span className="text-muted-foreground">({crypto.symbol})</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {crypto.symbol}
                      </div>
                    </div>
                  </div>
                  
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-medium tabular-nums">
                      {formatPrice(Number(crypto.price) || 0)}
                    </div>
                    <div className={`text-xs font-medium ${
                      (Number(crypto.change24h) || 0) >= 0 ? 'text-success' : 'text-destructive'
                    }`}>
                      {(Number(crypto.change24h) || 0) >= 0 ? '+' : ''}{(Number(crypto.change24h) || 0).toFixed(2)}%
                    </div>
                  </div>
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
    {keyboardSpace > 0 && <div aria-hidden="true" style={{ height: keyboardSpace }} />}
    </>
  );
};