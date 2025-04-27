
import { useState } from "react";
import { TradeDetails } from "../../types";
import { toast } from "sonner";
import { DUST_THRESHOLD } from "@/constants/wallet";

export const useTradeConfirmation = (onTradeComplete: () => void) => {
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [tradeDetails, setTradeDetails] = useState<TradeDetails | null>(null);

  const handleConfirmTrade = (details: TradeDetails) => {
    if (details.type === "SWAP") {
      console.log("SWAP confirmation details:", {
        from: `${details.fromAmount} ${details.fromCrypto}`,
        to: `${details.toAmount} ${details.toCrypto}`,
        price: details.price,
        fromName: details.fromCryptoName,
        toName: details.toCryptoName
      });
    }
    
    setTradeDetails(details);
    setIsConfirmDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsConfirmDialogOpen(false);
  };

  return {
    isConfirmDialogOpen,
    tradeDetails,
    handleConfirmTrade,
    handleCloseDialog,
    onTradeComplete
  };
};
