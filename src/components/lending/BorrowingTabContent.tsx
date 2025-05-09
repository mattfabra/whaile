
import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { SearchIcon } from "lucide-react";
import { CryptoCard } from "./CryptoCard";
import { useInsurance } from "@/hooks/useInsurance";
import { TOKEN_LENDING_RATES } from "@/services/crypto/lending/lendingService";
import { BorrowingActionDialog } from "./BorrowingActionDialog";

export function BorrowingTabContent() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredTokens, setFilteredTokens] = useState<string[]>([]);
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [showActionDialog, setShowActionDialog] = useState(false);
  const { borrowingPositions } = useInsurance();
  
  // Default tokens to show
  const defaultTokens = ["BTC", "ETH", "USDT", "SOL"];
  
  // All available tokens
  const allTokens = Object.keys(TOKEN_LENDING_RATES);
  
  // Get tokens with active positions
  const activeTokens = borrowingPositions.map(position => position.asset);
  
  // Handle search input change
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    
    if (!e.target.value) {
      setFilteredTokens([]);
    } else {
      const filtered = allTokens.filter(token => 
        token.toLowerCase().includes(e.target.value.toLowerCase())
      );
      setFilteredTokens(filtered);
    }
  };
  
  // Handle token selection
  const handleSelectToken = (token: string) => {
    setSelectedToken(token);
    setShowActionDialog(true);
  };
  
  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <SearchIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar token..."
          className="pl-9"
          value={searchTerm}
          onChange={handleSearch}
        />
      </div>
      
      {/* Search Results */}
      {searchTerm && filteredTokens.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Resultados da busca</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredTokens.map((token) => {
              const isActive = activeTokens.includes(token);
              return (
                <CryptoCard
                  key={token}
                  symbol={token}
                  type="borrowing"
                  isActive={isActive}
                  onClick={() => handleSelectToken(token)}
                />
              );
            })}
          </div>
        </div>
      )}
      
      {/* Active Positions */}
      {activeTokens.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Suas posições ativas</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {activeTokens.map((token) => (
              <CryptoCard
                key={token}
                symbol={token}
                type="borrowing"
                isActive={true}
                onClick={() => handleSelectToken(token)}
              />
            ))}
          </div>
        </div>
      )}
      
      {/* Main Tokens */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium">Principais tokens</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {defaultTokens.map((token) => {
            // Skip if already shown in active positions
            if (activeTokens.includes(token)) return null;
            
            return (
              <CryptoCard
                key={token}
                symbol={token}
                type="borrowing"
                isActive={false}
                onClick={() => handleSelectToken(token)}
              />
            );
          })}
        </div>
      </div>
      
      {/* Action Dialog */}
      {selectedToken && (
        <BorrowingActionDialog 
          token={selectedToken}
          open={showActionDialog}
          onClose={() => {
            setShowActionDialog(false);
            setSelectedToken(null);
          }}
        />
      )}
    </div>
  );
}
