import { useState, useMemo } from "react";
import type { CryptoPrice } from "@/services/crypto/types";

export const useCryptoSearch = (prices: CryptoPrice[]) => {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredResults = useMemo(() => {
    if (!searchQuery.trim()) {
      return [];
    }

    const query = searchQuery.toLowerCase().trim();
    
    return prices
      .filter(crypto => 
        crypto.symbol.toLowerCase().includes(query) ||
        crypto.name.toLowerCase().includes(query)
      )
      .sort((a, b) => {
        // Prioritize exact symbol matches
        const aSymbolExact = a.symbol.toLowerCase() === query;
        const bSymbolExact = b.symbol.toLowerCase() === query;
        
        if (aSymbolExact && !bSymbolExact) return -1;
        if (!aSymbolExact && bSymbolExact) return 1;

        // Then prioritize symbol starts with
        const aSymbolStarts = a.symbol.toLowerCase().startsWith(query);
        const bSymbolStarts = b.symbol.toLowerCase().startsWith(query);
        
        if (aSymbolStarts && !bSymbolStarts) return -1;
        if (!aSymbolStarts && bSymbolStarts) return 1;

        // Then prioritize name starts with
        const aNameStarts = a.name.toLowerCase().startsWith(query);
        const bNameStarts = b.name.toLowerCase().startsWith(query);
        
        if (aNameStarts && !bNameStarts) return -1;
        if (!aNameStarts && bNameStarts) return 1;

        // Finally sort by market cap (descending)
        return b.marketCap - a.marketCap;
      })
      .slice(0, 10); // Limit results
  }, [prices, searchQuery]);

  const clearSearch = () => {
    setSearchQuery("");
  };

  return {
    searchQuery,
    setSearchQuery,
    filteredResults,
    clearSearch
  };
};