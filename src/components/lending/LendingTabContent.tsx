
import React, { useState, useRef, useEffect } from "react";
import { CryptoDropdown } from "../trading/quick-trade/CryptoDropdown";
import { CryptoCard } from "./CryptoCard";
import { TOKEN_LENDING_RATES, getTokenAPY } from "@/services/crypto/lending";  // Updated import
import { LendingActionDialog } from "./LendingActionDialog";
import { MyPositionsDialog } from "./dialogs/MyPositionsDialog";
import { useWallet } from "@/contexts/WalletContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export function LendingTabContent() {
  const { t } = useLanguage();
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [showActionDialog, setShowActionDialog] = useState(false);
  const [showPositionsDialog, setShowPositionsDialog] = useState(false);
  const [forceUpdate, setForceUpdate] = useState(0);
  const { lendingPositions } = useWallet();
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Listen for real-time updates
  useEffect(() => {
    const handleLendingUpdate = () => {
      setForceUpdate(prev => prev + 1);
    };
    
    window.addEventListener('lending-position-updated', handleLendingUpdate);
    
    return () => {
      window.removeEventListener('lending-position-updated', handleLendingUpdate);
    };
  }, []);
  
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
      {/* Header with My Positions button */}
      <div className="flex items-center justify-between">
        <div className="w-full">
          <CryptoDropdown
            value={selectedToken || ""}
            onChange={handleSelectToken}
            placeholder={t("lending.searchLend")}
          />
        </div>
        <Button 
          variant="outline" 
          onClick={() => setShowPositionsDialog(true)}
          className="ml-3 shrink-0"
        >
          <Eye className="w-4 h-4 mr-1" />
          {t("common.myPositions")}
        </Button>
      </div>
      
      {/* Active Positions */}
      {activeTokens.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center">
            <h3 className="text-sm font-medium">{t("home.activePositions")}</h3>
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
        <h3 className="text-sm font-medium">Principais tokens</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {allTokens.map((token) => {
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

      {/* My Positions Dialog */}
      <MyPositionsDialog
        open={showPositionsDialog}
        onClose={() => setShowPositionsDialog(false)}
        type="lending"
      />
    </div>
  );
}
