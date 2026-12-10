
import React, { useState, useRef, useEffect } from "react";
import { CryptoDropdown } from "../trading/quick-trade/CryptoDropdown";
import { CryptoCard } from "./CryptoCard";
import { TOKEN_LENDING_RATES, getTokenAPR } from "@/services/crypto/lending/lendingService";
import { BorrowingActionDialog } from "./BorrowingActionDialog";
import { MyPositionsDialog } from "./dialogs/MyPositionsDialog";
import { useWallet } from "@/contexts/WalletContext";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export function BorrowingTabContent() {
  const { t } = useLanguage();
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [showActionDialog, setShowActionDialog] = useState(false);
  const [showPositionsDialog, setShowPositionsDialog] = useState(false);
  const [forceUpdate, setForceUpdate] = useState(0);
  const { borrowingPositions } = useWallet();
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Listen for real-time updates
  useEffect(() => {
    const handleBorrowingUpdate = () => {
      setForceUpdate(prev => prev + 1);
    };
    
    window.addEventListener('borrowing-position-updated', handleBorrowingUpdate);
    
    return () => {
      window.removeEventListener('borrowing-position-updated', handleBorrowingUpdate);
    };
  }, []);
  
  // All available tokens
  const allTokens = Object.keys(TOKEN_LENDING_RATES);
  
  // Get tokens with active positions and group by token symbol
  const activePositionsByToken = borrowingPositions.reduce((acc, position) => {
    if (!acc[position.asset]) {
      acc[position.asset] = [];
    }
    acc[position.asset].push(position);
    return acc;
  }, {} as Record<string, typeof borrowingPositions>);
  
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
            placeholder={t("lending.searchBorrow")}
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
          <h3 className="text-sm font-medium">{t("home.activePositions")}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {activeTokens.map((token) => (
              activePositionsByToken[token].map((position) => (
                <CryptoCard
                  key={position.id}
                  symbol={token}
                  type="borrowing"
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

      {/* My Positions Dialog */}
      <MyPositionsDialog
        open={showPositionsDialog}
        onClose={() => setShowPositionsDialog(false)}
        type="borrowing"
      />
    </div>
  );
}
