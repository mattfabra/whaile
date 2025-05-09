
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useWallet } from "@/contexts/WalletContext";
import { getEstimatedApr } from "@/services/crypto/lendingService";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";
import { ArrowRight } from "lucide-react";

interface BorrowingDialogProps {
  open: boolean;
  onClose: () => void;
  asset: string;
  onSuccess?: (id: string) => void;
}

export function BorrowingDialog({ open, onClose, asset, onSuccess }: BorrowingDialogProps) {
  const { assets, createBorrowingPosition } = useWallet();
  const [borrowAmount, setBorrowAmount] = useState<string>("");
  const [collateralAsset, setCollateralAsset] = useState<string>("");
  const [collateralAmount, setCollateralAmount] = useState<string>("");
  
  // Get available collateral options (excluding borrowed asset)
  const collateralOptions = assets.filter(a => a.symbol !== asset && a.amount > 0);
  
  // Find collateral asset details
  const selectedCollateralAsset = assets.find(a => a.symbol === collateralAsset);
  const maxCollateral = selectedCollateralAsset?.amount || 0;
  
  // Get estimated APR for borrowing
  const apr = getEstimatedApr(asset);
  
  // Set first available asset as default collateral
  useEffect(() => {
    if (collateralOptions.length > 0 && !collateralAsset) {
      setCollateralAsset(collateralOptions[0].symbol);
    }
  }, [collateralOptions, collateralAsset]);
  
  // Handle amount input changes
  const handleBorrowAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/,/g, ".");
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setBorrowAmount(value);
    }
  };
  
  const handleCollateralAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/,/g, ".");
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setCollateralAmount(value);
    }
  };
  
  // Set max collateral amount
  const handleSetMaxCollateral = () => {
    setCollateralAmount(maxCollateral.toString());
  };
  
  // Calculate estimated interest
  const calculatedInterest = parseFloat(borrowAmount || "0") * (apr / 100) * (30 / 365);
  
  const handleConfirmBorrowing = () => {
    const borrowValue = parseFloat(borrowAmount);
    const collateralValue = parseFloat(collateralAmount);
    
    if (isNaN(borrowValue) || isNaN(collateralValue) || 
        borrowValue <= 0 || collateralValue <= 0) {
      return;
    }
    
    try {
      // Generate a unique position ID
      const positionId = Date.now().toString();
      
      // Create the borrowing position
      createBorrowingPosition(
        asset,
        borrowValue,
        apr,
        collateralAsset,
        collateralValue
      );
      
      // Close dialog
      onClose();
      
      // Call success callback with new position ID
      if (onSuccess) {
        onSuccess(positionId);
      }
    } catch (error) {
      console.error("Error creating borrowing position:", error);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            Tomar Empréstimo em {asset}
          </DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div>
            <label className="text-sm font-medium block mb-2">Quantidade a tomar:</label>
            <Input
              type="text"
              value={borrowAmount}
              onChange={handleBorrowAmountChange}
              placeholder={`0 ${asset}`}
              className="text-right"
            />
          </div>
          
          <div>
            <label className="text-sm font-medium block mb-2">Colateral:</label>
            <Select 
              value={collateralAsset} 
              onValueChange={setCollateralAsset}
              disabled={collateralOptions.length === 0}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecionar colateral" />
              </SelectTrigger>
              <SelectContent>
                {collateralOptions.map(asset => (
                  <SelectItem key={asset.symbol} value={asset.symbol}>
                    {asset.symbol} ({formatStakingNumber(asset.amount)} disponível)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">Quantidade de colateral:</label>
            <span className="text-xs text-muted-foreground ml-auto">
              Disponível: {formatStakingNumber(maxCollateral)} {collateralAsset}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <Input
              type="text"
              value={collateralAmount}
              onChange={handleCollateralAmountChange}
              placeholder={`0 ${collateralAsset}`}
              className="text-right"
              disabled={!collateralAsset}
            />
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleSetMaxCollateral}
              disabled={!collateralAsset}
            >
              Max
            </Button>
          </div>
          
          <div className="bg-muted/50 rounded-md p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-sm">APR estimado:</span>
              <span className="font-medium text-amber-500">{formatStakingNumber(apr)}%</span>
            </div>
            
            <div className="flex justify-between">
              <span className="text-sm">Juros estimados em 30 dias:</span>
              <span className="font-medium text-amber-500">
                {formatStakingNumber(calculatedInterest)} {asset}
              </span>
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button 
            onClick={handleConfirmBorrowing}
            disabled={
              !borrowAmount || parseFloat(borrowAmount) <= 0 || 
              !collateralAsset || !collateralAmount || 
              parseFloat(collateralAmount) <= 0 || 
              parseFloat(collateralAmount) > maxCollateral
            }
            className="gap-1"
          >
            Confirmar Empréstimo
            <ArrowRight className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
