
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
  calculateProjectedEarnings,
  getTokenLiquidity
} from "@/services/crypto/lending/lendingService";
import { Spinner } from "../ui/spinner";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { formatCryptoAmount } from "../portfolio/utils/formatters";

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
  const [loading, setLoading] = useState(false);
  const { assets, createLendingPosition } = useWallet();
  const { prices } = useCryptoPrices();
  
  // Get APY for the token
  const apy = getTokenAPY(token);
  
  // Find user's asset
  const userAsset = assets.find(asset => asset.symbol === token);
  const maxAmount = userAsset?.amount || 0;
  
  // Calculate projected earnings for different time periods
  const [projectedEarnings, setProjectedEarnings] = useState({
    daily: 0,
    weekly: 0,
    monthly: 0,
    yearly: 0
  });
  
  // Get token price
  const tokenPrice = prices.find(p => p.symbol === token)?.price || 0;
  
  // Calculate pool liquidity
  const poolLiquidity = getTokenLiquidity(token);
  const formattedLiquidity = new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(poolLiquidity);
  
  // Calculate projected earnings whenever amount changes
  useEffect(() => {
    const numAmount = parseFloat(amount) || 0;
    if (numAmount > 0) {
      setProjectedEarnings({
        daily: calculateProjectedEarnings(numAmount, apy, 1),
        weekly: calculateProjectedEarnings(numAmount, apy, 7),
        monthly: calculateProjectedEarnings(numAmount, apy, 30),
        yearly: calculateProjectedEarnings(numAmount, apy, 365)
      });
    } else {
      setProjectedEarnings({ daily: 0, weekly: 0, monthly: 0, yearly: 0 });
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
  
  // Calculate token value in USD
  const amountUSD = (parseFloat(amount) || 0) * tokenPrice;
  const formattedAmountUSD = new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amountUSD);

  // Calculate total amount after 1 year
  const totalAfterYear = (parseFloat(amount) || 0) + projectedEarnings.yearly;
  
  // Format numbers with thousands separator
  const formatNumber = (value: number): string => {
    return value.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Emprestar {token}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-2">
          <div className="flex items-center justify-between text-sm">
            <span>Liquidez do pool:</span>
            <span className="font-medium">{formattedLiquidity}</span>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label htmlFor="amount">Valor a emprestar</Label>
              <span className="text-xs text-muted-foreground">
                Disponível: {formatNumber(maxAmount)} {token}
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
            {!invalidAmount && amount && (
              <p className="text-xs text-muted-foreground">
                ≈ {formattedAmountUSD}
              </p>
            )}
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
            
            <div className="space-y-2">
              <p className="text-sm font-medium">Rendimento projetado:</p>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="text-xs space-y-1">
                  <div className="flex justify-between">
                    <span>Diário:</span>
                    <span className="font-medium">
                      +{formatNumber(projectedEarnings.daily)} {token}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>7 dias:</span>
                    <span className="font-medium">
                      +{formatNumber(projectedEarnings.weekly)} {token}
                    </span>
                  </div>
                </div>
                
                <div className="text-xs space-y-1">
                  <div className="flex justify-between">
                    <span>30 dias:</span>
                    <span className="font-medium">
                      +{formatNumber(projectedEarnings.monthly)} {token}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>1 ano:</span>
                    <span className="font-medium">
                      +{formatNumber(projectedEarnings.yearly)} {token}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="pt-2 border-t border-border">
              <div className="flex justify-between">
                <span className="text-sm">Total após 1 ano</span>
                <span className="text-sm font-medium">
                  {formatNumber(totalAfterYear)} {token}
                </span>
              </div>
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
