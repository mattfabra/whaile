
import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { SearchIcon } from "lucide-react";
import { CryptoCard } from "./CryptoCard";
import { useInsurance } from "@/hooks/useInsurance";
import { TOKEN_LENDING_RATES, getTokenAPR } from "@/services/crypto/lending/lendingService";
import { BorrowingActionDialog } from "./BorrowingActionDialog";

export function BorrowingTabContent() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredTokens, setFilteredTokens] = useState<string[]>([]);
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [showActionDialog, setShowActionDialog] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const { borrowingPositions } = useInsurance();
  const searchInputRef = useRef<HTMLDivElement>(null);
  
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
    setShowDropdown(false);
    setSearchTerm("");
  };
  
  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchInputRef.current && !searchInputRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  
  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative" ref={searchInputRef}>
        <SearchIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar token..."
          className="pl-9"
          value={searchTerm}
          onChange={handleSearch}
          onFocus={() => setShowDropdown(true)}
        />
        
        {/* Search Dropdown */}
        {showDropdown && (
          <div className="absolute z-10 mt-1 w-full bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
            {filteredTokens.length > 0 ? (
              filteredTokens.map((token) => (
                <div 
                  key={token}
                  className="flex items-center justify-between p-2 hover:bg-accent cursor-pointer"
                  onClick={() => handleSelectToken(token)}
                >
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-xs font-semibold mr-2">
                      {token.substring(0, 2)}
                    </div>
                    <span>{token}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{getTokenAPR(token)}% APR</span>
                </div>
              ))
            ) : (
              searchTerm ? (
                <div className="p-2 text-center text-muted-foreground">Nenhum token encontrado</div>
              ) : (
                <div className="p-2 text-center text-muted-foreground">Digite para buscar tokens</div>
              )
            )}
          </div>
        )}
      </div>
      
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
