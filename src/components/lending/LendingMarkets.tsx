
import { useWallet } from "@/contexts/WalletContext";
import { LendingDialogController } from "./LendingDialogController";
import { CryptoSearchDropdown } from "./CryptoSearchDropdown";
import { FeaturedCryptoCards } from "./FeaturedCryptoCards";
import { ActiveLendingPositions, ActiveBorrowingPositions } from "./ActivePositionsCards";
import { useState, useEffect } from "react";

export function LendingMarkets() {
  const { lendingPositions, borrowingPositions, withdrawLending, repayBorrowing } = useWallet();
  const [recentPositionId, setRecentPositionId] = useState<string | null>(null);
  
  const dialogController = LendingDialogController();
  
  const handleWithdraw = (id: string) => {
    withdrawLending(id, lendingPositions.find(p => p.id === id)?.amount || 0);
  };
  
  const handleRepay = (id: string) => {
    repayBorrowing(id, borrowingPositions.find(p => p.id === id)?.amount || 0);
  };
  
  const handleSelectCrypto = (symbol: string, type: "lend" | "borrow") => {
    if (type === "lend") {
      dialogController.openLendingDialog(symbol, (newPositionId) => {
        // Set recent position ID after successful operation
        setRecentPositionId(newPositionId);
      });
    } else {
      dialogController.openBorrowingDialog(symbol, (newPositionId) => {
        // Set recent position ID after successful operation
        setRecentPositionId(newPositionId);
      });
    }
  };
  
  // Auto-highlight newly created positions
  useEffect(() => {
    if (recentPositionId) {
      // Find element by ID and add highlight class
      const element = document.getElementById(`position-${recentPositionId}`);
      if (element) {
        element.classList.add('bg-muted/50', 'border-primary');
        element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        
        // Remove highlight after a few seconds
        setTimeout(() => {
          element.classList.remove('bg-muted/50', 'border-primary');
          setRecentPositionId(null);
        }, 3000);
      }
    }
  }, [recentPositionId]);
  
  // Sort positions with the most recent first
  const orderedLendingPositions = [...lendingPositions].sort((a, b) => 
    new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  );
  
  const orderedBorrowingPositions = [...borrowingPositions].sort((a, b) => 
    new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  );
  
  return (
    <div className="space-y-4">
      <CryptoSearchDropdown
        onSelectCrypto={handleSelectCrypto}
        placeholder="Buscar cripto para emprestar ou tomar..."
      />
      
      <ActiveLendingPositions
        positions={orderedLendingPositions}
        onWithdraw={handleWithdraw}
      />
      
      <ActiveBorrowingPositions
        positions={orderedBorrowingPositions}
        onRepay={handleRepay}
      />
      
      {lendingPositions.length === 0 && borrowingPositions.length === 0 && (
        <FeaturedCryptoCards
          onLend={(symbol) => dialogController.openLendingDialog(symbol, setRecentPositionId)}
          onBorrow={(symbol) => dialogController.openBorrowingDialog(symbol, setRecentPositionId)}
        />
      )}
      
      {dialogController.dialogElements}
    </div>
  );
}
