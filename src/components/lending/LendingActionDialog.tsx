
import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useWallet } from "@/contexts/WalletContext";
import { 
  getTokenAPY, 
  calculateProjectedEarnings 
} from "@/services/crypto/lending/lendingService";
import { Spinner } from "../ui/spinner";

interface LendingActionDialogProps {
  token: string;
  open: boolean;
  onClose: () => void;
}

export function LendingActionDialog({
  token,
  open,
  onClose
}: LendingActionDialogProps) {
  const [amount, setAmount] = useState("");
  const [invalidAmount, setInvalidAmount] = useState(false);
  const [projectedEarnings, setProjectedEarnings] = useState(0);
  const [loading, setLoading] = useState(false);
  const { assets, createLendingPosition } = useWallet();
  
  // Get APY for the token
  const apy = getTokenAPY(token);
  
  // Find user's asset
  const userAsset = assets.find(asset => asset.symbol === token);
  const maxAmount = userAsset?.amount || 0;
  
  // Calculate projected earnings whenever amount changes
  useEffect(() => {
    const numAmount = parseFloat(amount) || 0;
    if (numAmount > 0) {
      const earnings = calculateProjectedEarnings(numAmount, apy);
      setProjectedEarnings(earnings);
    } else {
      setProjectedEarnings(0);
    }
  }, [amount, apy]);
  
  // Handle amount change
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Only allow numbers and one decimal point
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setAmount(value);
      
      // Validate amount
      const numValue = parseFloat(value) || 0;
      setInvalidAmount(numValue <= 0 || numValue > maxAmount);
    }
  };
  
  // Handle max button click
  const handleMaxClick = () => {
    if (maxAmount > 0) {
      setAmount(maxAmount.toString());
      setInvalidAmount(false);
    }
  };
  
  // Handle confirm button click
  const handleConfirm = async () => {
    const numAmount = parseFloat(amount);
    
    if (isNaN(numAmount) || numAmount <= 0 || numAmount > maxAmount) {
      setInvalidAmount(true);
      return;
    }
    
    setLoading(true);
    try {
      const success = await createLendingPosition(token, numAmount, apy);
      
      if (success) {
        onClose();
      }
    } catch (error) {
      console.error("Error confirming lending:", error);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Emprestar {token}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label htmlFor="amount">Valor a emprestar</Label>
              <span className="text-xs text-muted-foreground">
                Disponível: {maxAmount.toLocaleString()} {token}
              </span>
            </div>
            <div className="flex space-x-2">
              <Input
                id="amount"
                value={amount}
                onChange={handleAmountChange}
                placeholder={`0.00 ${token}`}
                className={invalidAmount ? "border-destructive" : ""}
              />
              <Button variant="outline" onClick={handleMaxClick} type="button">
                Max
              </Button>
            </div>
            {invalidAmount && (
              <p className="text-xs text-destructive">
                {parseFloat(amount) <= 0 ? "Insira um valor maior que zero." : "Saldo insuficiente."}
              </p>
            )}
          </div>
          
          <div className="p-4 bg-muted rounded-md space-y-3">
            <div className="flex justify-between">
              <span className="text-sm">APY</span>
              <span className="text-sm font-medium">{apy}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Rendimento projetado (1 ano)</span>
              <span className="text-sm font-medium">
                +{projectedEarnings.toLocaleString()} {token}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Total após 1 ano</span>
              <span className="text-sm font-medium">
                {(parseFloat(amount) || 0 + projectedEarnings).toLocaleString()} {token}
              </span>
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button onClick={onClose} variant="outline">
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirm} 
            disabled={invalidAmount || amount === "" || loading}>
            {loading && <Spinner className="mr-2 h-4 w-4" />}
            {loading ? "Processando..." : "Confirmar operação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
