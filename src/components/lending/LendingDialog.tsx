
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWallet } from "@/contexts/WalletContext";
import { getEstimatedApy } from "@/services/crypto/lendingService";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";
import { ArrowRight } from "lucide-react";

interface LendingDialogProps {
  open: boolean;
  onClose: () => void;
  asset: string;
  onSuccess?: (id: string) => void;
}

export function LendingDialog({ open, onClose, asset, onSuccess }: LendingDialogProps) {
  const { assets, createLendingPosition } = useWallet();
  const [amount, setAmount] = useState<string>("");
  const [simulatedReturn, setSimulatedReturn] = useState<number>(0);
  
  // Find user's available balance for this asset
  const userAsset = assets.find(a => a.symbol === asset);
  const maxAmount = userAsset?.amount || 0;
  
  // Get dynamic APY based on market conditions
  const apy = getEstimatedApy(asset);
  
  // Calculate return estimation when amount changes
  useEffect(() => {
    if (!amount || isNaN(parseFloat(amount))) {
      setSimulatedReturn(0);
      return;
    }
    
    const principal = parseFloat(amount);
    // Simple interest calculation for 30 days
    const estimatedReturn = principal * (apy / 100) * (30 / 365);
    setSimulatedReturn(estimatedReturn);
  }, [amount, apy]);
  
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/,/g, ".");
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setAmount(value);
    }
  };
  
  const handleSetMaxAmount = () => {
    setAmount(maxAmount.toString());
  };
  
  const handleConfirmLending = () => {
    const amountValue = parseFloat(amount);
    if (isNaN(amountValue) || amountValue <= 0) return;
    
    try {
      // Generate a unique ID for this position
      const positionId = Date.now().toString();
      
      // Create the lending position
      createLendingPosition(asset, amountValue, apy);
      
      // Close dialog
      onClose();
      
      // Call success callback with the new position ID
      if (onSuccess) {
        onSuccess(positionId);
      }
    } catch (error) {
      console.error("Error creating lending position:", error);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            Emprestar {asset}
          </DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Quantidade a emprestar:</label>
            <span className="text-sm text-muted-foreground">
              Disponível: {formatStakingNumber(maxAmount)} {asset}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <Input
              type="text"
              value={amount}
              onChange={handleAmountChange}
              placeholder={`0 ${asset}`}
              className="text-right"
            />
            <Button variant="outline" size="sm" onClick={handleSetMaxAmount}>
              Max
            </Button>
          </div>
          
          <div className="bg-muted/50 rounded-md p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-sm">APY estimado:</span>
              <span className="font-medium text-green-500">{formatStakingNumber(apy)}%</span>
            </div>
            
            <div className="flex justify-between">
              <span className="text-sm">Retorno estimado em 30 dias:</span>
              <span className="font-medium">
                {formatStakingNumber(simulatedReturn)} {asset}
              </span>
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button 
            onClick={handleConfirmLending} 
            disabled={!amount || parseFloat(amount) <= 0 || parseFloat(amount) > maxAmount}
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
