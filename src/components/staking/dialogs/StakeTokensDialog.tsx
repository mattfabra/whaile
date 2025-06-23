
import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWallet } from "@/contexts/WalletContext";
import { stakingConfig } from "../config";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { Slider } from "@/components/ui/slider";
import { 
  formatStakingNumber, 
  calculateProjectedEarnings, 
  getDynamicApy 
} from "@/services/crypto/stakingYieldService";

interface StakeTokensDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedAsset: string;
  setSelectedAsset: React.Dispatch<React.SetStateAction<string>>;
}

export const StakeTokensDialog: React.FC<StakeTokensDialogProps> = ({
  open,
  onOpenChange,
  selectedAsset,
  setSelectedAsset
}) => {
  const { assets, createStakingPosition } = useWallet();
  const { prices } = useCryptoPrices();
  
  const [amount, setAmount] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [percentage, setPercentage] = useState<number>(100);
  const [lockPeriod, setLockPeriod] = useState<number>(30); // Default 30 days lock
  const [dynamicApy, setDynamicApy] = useState<number>(5); // Default APY
  
  const asset = assets.find(a => a.symbol === selectedAsset);
  const maxAmount = asset?.amount || 0;
  const calculatedAmount = (maxAmount * percentage) / 100;
  
  // Get dynamic APY based on selected asset, amount, and lock period
  useEffect(() => {
    if (selectedAsset && open) {
      const numAmount = parseFloat(amount) || calculatedAmount || 0;
      const apy = getDynamicApy(selectedAsset, numAmount, lockPeriod);
      setDynamicApy(apy);
    }
  }, [selectedAsset, amount, calculatedAmount, lockPeriod, open]);
  
  // Update amount when percentage changes and initialize with calculated amount
  useEffect(() => {
    if (maxAmount > 0) {
      const newAmount = calculatedAmount.toString();
      setAmount(newAmount);
    }
  }, [percentage, maxAmount, calculatedAmount]);
  
  // Initialize amount when dialog opens
  useEffect(() => {
    if (open && maxAmount > 0 && !amount) {
      setAmount(calculatedAmount.toString());
    }
  }, [open, maxAmount, calculatedAmount, amount]);
  
  const handleStake = async () => {
    if (!selectedAsset || !amount) return;
    
    try {
      setIsSubmitting(true);
      await createStakingPosition(selectedAsset, parseFloat(amount), dynamicApy);
      onOpenChange(false);
    } catch (error) {
      console.error("Error creating staking position:", error);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Calculate projected earnings - use calculatedAmount as fallback
  const effectiveAmount = parseFloat(amount) || calculatedAmount || 0;
  const projectedEarnings = calculateProjectedEarnings(
    effectiveAmount,
    dynamicApy,
    lockPeriod
  );
  
  // Get token price
  const getTokenPrice = () => {
    const priceData = prices?.find(p => p.symbol === selectedAsset);
    return priceData?.price || 0;
  };
  
  const calculateUsdValue = (tokenAmount: number) => {
    return tokenAmount * getTokenPrice();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Stake {selectedAsset}</DialogTitle>
        </DialogHeader>
        <div className="py-4 space-y-5">
          <div>
            <div className="flex justify-between mb-2">
              <Label htmlFor="stake-amount">Quantidade para Stake</Label>
              <span className="text-sm text-muted-foreground">
                Disponível: {formatStakingNumber(maxAmount)} {selectedAsset}
              </span>
            </div>
            
            <div className="flex gap-2">
              <Input
                id="stake-amount"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="flex-1"
              />
              <Button variant="outline" disabled>
                {selectedAsset}
              </Button>
            </div>
            
            {effectiveAmount > 0 && (
              <div className="text-xs text-muted-foreground mt-1">
                ≈ ${formatStakingNumber(calculateUsdValue(effectiveAmount))} USD
              </div>
            )}
            
            <div className="mt-4">
              <div className="flex justify-between mb-2">
                <span className="text-sm">{percentage}%</span>
              </div>
              
              <Slider
                value={[percentage]}
                onValueChange={(values) => setPercentage(values[0])}
                min={1}
                max={100}
                step={1}
                className="my-4"
              />
              
              <div className="flex justify-between">
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setPercentage(25)}
                >
                  25%
                </Button>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setPercentage(50)}
                >
                  50%
                </Button>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setPercentage(75)}
                >
                  75%
                </Button>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setPercentage(100)}
                >
                  Max
                </Button>
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="lock-period">Período de Bloqueio (Dias)</Label>
              <div className="flex items-center mt-2">
                <Slider
                  id="lock-period"
                  value={[lockPeriod]}
                  onValueChange={(values) => setLockPeriod(values[0])}
                  min={1}
                  max={365}
                  step={1}
                  className="flex-1 mr-4"
                />
                <span className="w-12 text-right">{lockPeriod}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Períodos mais longos oferecem APY maior
              </div>
            </div>
            
            <div className="p-4 bg-muted rounded-lg space-y-3 mt-4">
              <div className="flex justify-between">
                <span className="text-sm">Rendimento Anual (APY)</span>
                <span className="font-semibold text-success">{formatStakingNumber(dynamicApy)}%</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-sm">Ganhos Projetados ({lockPeriod} dias)</span>
                <span className="font-semibold">
                  {formatStakingNumber(projectedEarnings)} {selectedAsset}
                </span>
              </div>
              
              <div className="text-xs text-muted-foreground">
                Rendimentos projetados são estimativas e podem variar com condições de mercado
              </div>
            </div>
          </div>
          
          <Button
            onClick={handleStake}
            className="w-full"
            disabled={isSubmitting || effectiveAmount <= 0 || !selectedAsset || effectiveAmount > maxAmount}
          >
            {isSubmitting ? "Processando..." : `Stake ${selectedAsset}`}
          </Button>
          
          {effectiveAmount > maxAmount && (
            <div className="text-center text-destructive text-sm">
              Saldo de {selectedAsset} insuficiente
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
