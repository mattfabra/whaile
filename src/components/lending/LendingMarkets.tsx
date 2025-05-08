
import { useWallet } from "@/contexts/WalletContext";
import { LendingDialogController } from "./LendingDialogController";
import { CryptoSearchDropdown } from "./CryptoSearchDropdown";
import { FeaturedCryptoCards } from "./FeaturedCryptoCards";
import { ActiveLendingPositions, ActiveBorrowingPositions } from "./ActivePositionsCards";

export function LendingMarkets() {
  const { lendingPositions, borrowingPositions, withdrawLending, repayBorrowing } = useWallet();
  const dialogController = LendingDialogController();
  
  const handleWithdraw = (id: string) => {
    withdrawLending(id, lendingPositions.find(p => p.id === id)?.amount || 0);
  };
  
  const handleRepay = (id: string) => {
    repayBorrowing(id, borrowingPositions.find(p => p.id === id)?.amount || 0);
  };
  
  const handleSelectCrypto = (symbol: string, type: "lend" | "borrow") => {
    if (type === "lend") {
      dialogController.openLendingDialog(symbol);
    } else {
      dialogController.openBorrowingDialog(symbol);
    }
  };
  
  return (
    <div className="space-y-4">
      <CryptoSearchDropdown
        onSelectCrypto={handleSelectCrypto}
        placeholder="Buscar cripto para emprestar ou tomar..."
      />
      
      <ActiveLendingPositions
        positions={lendingPositions}
        onWithdraw={handleWithdraw}
      />
      
      <ActiveBorrowingPositions
        positions={borrowingPositions}
        onRepay={handleRepay}
      />
      
      {lendingPositions.length === 0 && borrowingPositions.length === 0 && (
        <FeaturedCryptoCards
          onLend={dialogController.openLendingDialog}
          onBorrow={dialogController.openBorrowingDialog}
        />
      )}
      
      {dialogController.dialogElements}
    </div>
  );
}
