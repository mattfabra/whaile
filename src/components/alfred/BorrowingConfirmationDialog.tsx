import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useToast } from "@/hooks/use-toast";

interface SimplePrice {
  symbol: string;
  price: number;
}

interface BorrowingConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  borrowAsset: string;
  borrowAmount: number;
  collateralAsset: string;
  prices: SimplePrice[];
  onConfirm: (collateralAmount: number) => void;
  onCancel: () => void;
}

// Calculate minimum required collateral with 1.25x safety margin
const calculateRequiredCollateral = (
  borrowAsset: string,
  borrowAmount: number,
  collateralAsset: string,
  prices: SimplePrice[]
): number => {
  const borrowPrice = prices.find(p => p.symbol === borrowAsset);
  const collateralPrice = prices.find(p => p.symbol === collateralAsset);
  
  if (!borrowPrice || !collateralPrice) return 0;
  
  // Calculate USD value of borrow amount
  const borrowValueUSD = borrowAmount * borrowPrice.price;
  
  // Apply 1.25x safety margin
  const safetyMargin = 1.25;
  const requiredCollateralValueUSD = borrowValueUSD * safetyMargin;
  
  // Convert back to collateral asset amount
  return requiredCollateralValueUSD / collateralPrice.price;
};

export const BorrowingConfirmationDialog: React.FC<BorrowingConfirmationDialogProps> = ({
  open,
  onOpenChange,
  borrowAsset,
  borrowAmount,
  collateralAsset,
  prices,
  onConfirm,
  onCancel
}) => {
  const [collateralAmount, setCollateralAmount] = useState("");
  const [minRequiredCollateral, setMinRequiredCollateral] = useState(0);
  const [borrowValueUSD, setBorrowValueUSD] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const { assets } = useWallet();
  const { toast } = useToast();

  // Calculate minimum required collateral when dialog opens
  useEffect(() => {
    if (open && borrowAsset && borrowAmount && collateralAsset) {
      const borrowPrice = prices.find(p => p.symbol === borrowAsset);
      const collateralPrice = prices.find(p => p.symbol === collateralAsset);
      
      if (borrowPrice && collateralPrice) {
        const borrowUSD = borrowAmount * borrowPrice.price;
        setBorrowValueUSD(borrowUSD);
        
        const requiredCollateral = calculateRequiredCollateral(
          borrowAsset,
          borrowAmount,
          collateralAsset,
          prices
        );
        
        setMinRequiredCollateral(requiredCollateral);
        setCollateralAmount(requiredCollateral.toFixed(6));
      }
    }
  }, [open, borrowAsset, borrowAmount, collateralAsset, prices]);

  const handleConfirm = async () => {
    const amount = parseFloat(collateralAmount);
    
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Erro",
        description: "Por favor, insira uma quantidade válida de colateral.",
        variant: "destructive",
      });
      return;
    }

    if (amount < minRequiredCollateral) {
      toast({
        title: "Colateral Insuficiente",
        description: "Quantidade de colateral insuficiente. Por favor, aumente para o mínimo necessário.",
        variant: "destructive",
      });
      return;
    }

    // Check if user has enough balance
    const userAsset = assets.find(a => a.symbol === collateralAsset);
    if (!userAsset || userAsset.amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você não possui ${collateralAsset} suficiente. Saldo disponível: ${userAsset?.amount?.toFixed(6) || 0}`,
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      await onConfirm(amount);
      onOpenChange(false);
    } catch (error) {
      console.error("Borrowing confirmation error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setCollateralAmount("");
    onCancel();
    onOpenChange(false);
  };

  const userBalance = assets.find(a => a.symbol === collateralAsset)?.amount || 0;
  const isInsufficientBalance = userBalance < parseFloat(collateralAmount || "0");
  const isInsufficientCollateral = parseFloat(collateralAmount || "0") < minRequiredCollateral;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Confirmar Empréstimo</DialogTitle>
          <DialogDescription>
            Configure o colateral necessário para o empréstimo
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* Borrowing Details */}
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Empréstimo:</span>
              <span className="font-medium">
                {borrowAmount} {borrowAsset} (~${borrowValueUSD.toLocaleString()})
              </span>
            </div>
          </div>

          {/* Collateral Asset (Read-only) */}
          <div className="space-y-2">
            <Label htmlFor="collateral-asset">Token de Colateral</Label>
            <Input
              id="collateral-asset"
              value={collateralAsset}
              disabled
              className="bg-muted"
            />
          </div>

          {/* Collateral Amount (Editable) */}
          <div className="space-y-2">
            <Label htmlFor="collateral-amount">
              Quantidade de Colateral
              <span className="text-xs text-muted-foreground ml-2">
                (Mínimo: {minRequiredCollateral.toFixed(6)} {collateralAsset})
              </span>
            </Label>
            <Input
              id="collateral-amount"
              type="number"
              step="0.000001"
              value={collateralAmount}
              onChange={(e) => setCollateralAmount(e.target.value)}
              placeholder={`Mínimo ${minRequiredCollateral.toFixed(6)}`}
              className={isInsufficientCollateral ? "border-destructive" : ""}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Saldo disponível: {userBalance.toFixed(6)} {collateralAsset}</span>
            </div>
          </div>

          {/* Warnings */}
          {(isInsufficientCollateral || isInsufficientBalance) && (
            <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <AlertCircle className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
              <div className="text-sm text-destructive">
                {isInsufficientBalance && (
                  <p>Saldo insuficiente de {collateralAsset}.</p>
                )}
                {isInsufficientCollateral && (
                  <p>Quantidade de colateral abaixo do mínimo necessário.</p>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex sm:justify-between gap-3">
          <Button variant="outline" onClick={handleCancel} disabled={isLoading}>
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirm} 
            disabled={isLoading || isInsufficientBalance || isInsufficientCollateral}
          >
            {isLoading ? "Confirmando..." : "Confirmar Empréstimo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};