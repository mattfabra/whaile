
import React, { useState, useRef } from "react";
import { CryptoDropdown } from "../trading/quick-trade/CryptoDropdown";
import { CryptoCard } from "./CryptoCard";
import { TOKEN_LENDING_RATES, getTokenAPY } from "@/services/crypto/lending/lendingService";
import { LendingActionDialog } from "./LendingActionDialog";
import { useWallet } from "@/contexts/WalletContext";
import { Badge } from "@/components/ui/badge";

export function LendingTabContent() {
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [showActionDialog, setShowActionDialog] = useState(false);
  const { lendingPositions } = useWallet();
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Default tokens to show
  const defaultTokens = ["BTC", "ETH", "USDT", "SOL", "BNB", "XRP"];
  
  // All available tokens
  const allTokens = Object.keys(TOKEN_LENDING_RATES);
  
  // Get tokens with active positions and group by token symbol
  const activePositionsByToken = lendingPositions.reduce((acc, position) => {
    if (!acc[position.asset]) {
      acc[position.asset] = [];
    }
    acc[position.asset].push(position);
    return acc;
  }, {} as Record<string, typeof lendingPositions>);
  
  const activeTokens = Object.keys(activePositionsByToken);
  
  // Handle token selection from dropdown
  const handleSelectToken = (token: string) => {
    setSelectedToken(token);
    setShowActionDialog(true);
  };
  
  return (
    <div className="space-y-4">
      {/* CryptoDropdown */}
      <div className="w-full">
        <CryptoDropdown
          value={selectedToken || ""}
          onChange={handleSelectToken}
          placeholder="Buscar token para emprestar"
        />
      </div>
      
      {/* Active Positions */}
      {activeTokens.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center">
            <h3 className="text-sm font-medium">Suas posições ativas</h3>
            <Badge variant="outline" className="ml-2 bg-primary/10">
              {lendingPositions.length} posição{lendingPositions.length !== 1 ? 'ões' : ''}
            </Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {activeTokens.map((token) => (
              activePositionsByToken[token].map((position) => (
                <CryptoCard
                  key={position.id}
                  symbol={token}
                  type="lending"
                  isActive={true}
                  onClick={() => handleSelectToken(token)}
                  positionId={position.id}
                />
              ))
            ))}
          </div>
        </div>
      )}
      
      {/* Main Tokens */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium">Tokens disponíveis para empréstimo</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {defaultTokens.map((token) => {
            // Skip if already shown in active positions
            if (activeTokens.includes(token)) return null;
            
            return (
              <CryptoCard
                key={token}
                symbol={token}
                type="lending"
                isActive={false}
                onClick={() => handleSelectToken(token)}
              />
            );
          })}
        </div>
      </div>
      
      {/* More tokens section */}
      {allTokens.length > defaultTokens.length && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Mais tokens</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {allTokens
              .filter(token => !defaultTokens.includes(token) && !activeTokens.includes(token))
              .map((token) => (
                <CryptoCard
                  key={token}
                  symbol={token}
                  type="lending"
                  isActive={false}
                  onClick={() => handleSelectToken(token)}
                />
              ))}
          </div>
        </div>
      )}
      
      {/* Action Dialog */}
      {selectedToken && (
        <LendingActionDialog 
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
