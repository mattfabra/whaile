
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CryptoPrice } from "@/services/crypto/types";

interface TradeConfirmDialogProps {
  showConfirm: boolean;
  setShowConfirm: (show: boolean) => void;
  tradeType: "buy" | "sell" | "swap";
  selectedCrypto: string;
  targetCrypto: string;
  amount: string;
  prices: CryptoPrice[];
  formatDate: (date: Date) => string;
  isValid: boolean;
  errorMessage: string;
  handleTrade: () => void;
}

export const TradeConfirmDialog: React.FC<TradeConfirmDialogProps> = ({
  showConfirm,
  setShowConfirm,
  tradeType,
  selectedCrypto,
  targetCrypto,
  amount,
  prices,
  formatDate,
  isValid,
  errorMessage,
  handleTrade
}) => {
  return (
    <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {tradeType === "swap" ? "Confirm Swap" : `Confirm ${tradeType === "buy" ? "Purchase" : "Sale"}`}
          </DialogTitle>
          <DialogDescription>
            Please review the details of your transaction before confirming.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Operation:</span>
              <span className="font-medium">
                {tradeType === "swap" ? "Token Swap" : tradeType === "buy" ? "Buy" : "Sell"}
              </span>
            </div>
            
            {tradeType === "swap" ? (
              <>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">From Token:</span>
                  <span className="font-medium">{selectedCrypto}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">To Token:</span>
                  <span className="font-medium">{targetCrypto}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Token:</span>
                <span className="font-medium">{selectedCrypto}</span>
              </div>
            )}
            
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Amount:</span>
              <span className="font-medium">{amount} {selectedCrypto}</span>
            </div>
            
            {tradeType === "buy" && (
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Cost:</span>
                <span className="font-medium">
                  ${(parseFloat(amount) * (prices.find(c => c.symbol === selectedCrypto)?.price || 0)).toLocaleString()}
                </span>
              </div>
            )}
            
            {tradeType === "sell" && (
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Received:</span>
                <span className="font-medium">
                  ${(parseFloat(amount) * (prices.find(c => c.symbol === selectedCrypto)?.price || 0)).toLocaleString()}
                </span>
              </div>
            )}
            
            {tradeType === "swap" && (
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Estimated Receive:</span>
                <span className="font-medium">
                  {targetCrypto && (
                    (parseFloat(amount) * 
                    (prices.find(c => c.symbol === selectedCrypto)?.price || 0) / 
                    (prices.find(c => c.symbol === targetCrypto)?.price || 1)).toFixed(6)
                  )} {targetCrypto}
                </span>
              </div>
            )}
            
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Timestamp:</span>
              <span className="font-medium">{formatDate(new Date())}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Network Fee:</span>
              <span className="font-medium">0.001 ETH</span>
            </div>

            {!isValid && (
              <div className="mt-4 p-3 bg-destructive/10 rounded-lg text-destructive">
                <p className="text-sm">{errorMessage}</p>
              </div>
            )}

            <div className="mt-4 p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                Please verify all details carefully. This transaction cannot be reversed once confirmed.
              </p>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setShowConfirm(false)}>
            Cancel
          </Button>
          <Button onClick={handleTrade} disabled={!isValid}>
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
