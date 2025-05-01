
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { useWallet } from "@/contexts/WalletContext";
import { getEstimatedApr, getAssetRiskFactor, calculateMaxBorrowAmount } from "@/services/crypto";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";
import { ArrowRight } from "lucide-react";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

interface BorrowingDialogProps {
  open: boolean;
  onClose: () => void;
  asset: string;
}

export function BorrowingDialog({ open, onClose, asset }: BorrowingDialogProps) {
  const { assets, createBorrowingPosition } = useWallet();
  const [amount, setAmount] = useState<string>("");
  const [collateralAsset, setCollateralAsset] = useState<string>("");
  const [collateralAmount, setCollateralAmount] = useState<string>("");
  const [simulatedInterest, setSimulatedInterest] = useState<number>(0);
  const { prices } = useCryptoPrices();
  
  // Get assets that can be used as collateral (exclude the one being borrowed)
  const collateralOptions = assets.filter(a => a.symbol !== asset && a.amount > 0);
  
  // Get dynamic APR based on market conditions
  const apr = getEstimatedApr(asset);
  
  // Reset collateral when asset changes
  useEffect(() => {
    setCollateralAsset("");
    setCollateralAmount("");
  }, [asset]);
  
  // Update collateral amount when collateral asset changes
  useEffect(() => {
    if (!collateralAsset || !amount || isNaN(parseFloat(amount))) {
      setCollateralAmount("");
      return;
    }
    
    const borrowAmount = parseFloat(amount);
    const selectedCollateral = assets.find(a => a.symbol === collateralAsset);
    
    if (!selectedCollateral) {
      setCollateralAmount("");
      return;
    }
    
    // Calculate required collateral based on risk factor
    const riskFactor = getAssetRiskFactor(collateralAsset);
    const borrowAssetPrice = prices.find(p => p.symbol === asset)?.price || 1;
    const collateralAssetPrice = prices.find(p => p.symbol === collateralAsset)?.price || 1;
    
    const borrowValue = borrowAmount * borrowAssetPrice;
    const requiredCollateralValue = borrowValue / riskFactor;
    const requiredCollateralAmount = requiredCollateralValue / collateralAssetPrice;
    
    // Ensure we don't exceed user's balance
    const maxCollateral = Math.min(requiredCollateralAmount * 1.05, selectedCollateral.amount);
    setCollateralAmount(formatStakingNumber(maxCollateral));
    
  }, [collateralAsset, amount, assets, asset, prices]);
  
  // Calculate simulated interest when amount changes
  useEffect(() => {
    if (!amount || isNaN(parseFloat(amount))) {
      setSimulatedInterest(0);
      return;
    }
    
    const principal = parseFloat(amount);
    // Simple interest calculation for 30 days
    const estimatedInterest = principal * (apr / 100) * (30 / 365);
    setSimulatedInterest(estimatedInterest);
  }, [amount, apr]);
  
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/,/g, ".");
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setAmount(value);
    }
  };
  
  const handleCollateralAssetChange = (value: string) => {
    setCollateralAsset(value);
  };
  
  const handleCollateralAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/,/g, ".");
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setCollateralAmount(value);
    }
  };
  
  const getCurrentLTV = (): number => {
    if (!amount || !collateralAsset || !collateralAmount) return 0;
    
    const borrowAmount = parseFloat(amount);
    const collateralAmountValue = parseFloat(collateralAmount);
    
    const borrowAssetPrice = prices.find(p => p.symbol === asset)?.price || 1;
    const collateralAssetPrice = prices.find(p => p.symbol === collateralAsset)?.price || 1;
    
    const borrowValue = borrowAmount * borrowAssetPrice;
    const collateralValue = collateralAmountValue * collateralAssetPrice;
    
    return collateralValue > 0 ? (borrowValue / collateralValue) * 100 : 0;
  };
  
  const handleConfirmBorrowing = () => {
    const amountValue = parseFloat(amount);
    const collateralAmountValue = parseFloat(collateralAmount);
    
    if (isNaN(amountValue) || amountValue <= 0 || 
        isNaN(collateralAmountValue) || collateralAmountValue <= 0) return;
    
    try {
      createBorrowingPosition(asset, amountValue, apr, collateralAsset, collateralAmountValue);
      onClose();
    } catch (error) {
      console.error("Error creating borrowing position:", error);
    }
  };
  
  // Check if the selected collateral is enough
  const isCollateralEnough = (): boolean => {
    if (!amount || !collateralAsset || !collateralAmount) return false;
    
    const borrowAmount = parseFloat(amount);
    const collateralAmountValue = parseFloat(collateralAmount);
    
    const selectedCollateral = assets.find(a => a.symbol === collateralAsset);
    if (!selectedCollateral || collateralAmountValue > selectedCollateral.amount) return false;
    
    const ltv = getCurrentLTV();
    const maxLtv = getAssetRiskFactor(collateralAsset) * 100;
    
    return ltv <= maxLtv;
  };
  
  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            Tomar {asset} Emprestado
          </DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div>
            <label className="text-sm font-medium">Quantidade a tomar emprestada:</label>
            <Input
              type="text"
              value={amount}
              onChange={handleAmountChange}
              placeholder={`0 ${asset}`}
              className="mt-1"
            />
          </div>
          
          <div>
            <label className="text-sm font-medium">Selecione o colateral:</label>
            <Select value={collateralAsset} onValueChange={handleCollateralAssetChange}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Selecione um ativo" />
              </SelectTrigger>
              <SelectContent>
                {collateralOptions.map((asset) => (
                  <SelectItem key={asset.symbol} value={asset.symbol}>
                    {asset.symbol} ({formatStakingNumber(asset.amount)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {collateralAsset && (
            <div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Quantidade de colateral:</label>
                <span className="text-xs text-muted-foreground">
                  Disponível: {formatStakingNumber(assets.find(a => a.symbol === collateralAsset)?.amount || 0)} {collateralAsset}
                </span>
              </div>
              <Input
                type="text"
                value={collateralAmount}
                onChange={handleCollateralAmountChange}
                placeholder={`0 ${collateralAsset}`}
                className="mt-1"
              />
            </div>
          )}
          
          {collateralAsset && collateralAmount && (
            <div className="bg-muted/50 rounded-md p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">LTV (Loan-to-Value):</span>
                <span className={`font-medium ${getCurrentLTV() > 75 ? 'text-red-500' : 'text-green-500'}`}>
                  {formatStakingNumber(getCurrentLTV())}%
                </span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-sm">APR do empréstimo:</span>
                <span className="font-medium text-amber-500">{formatStakingNumber(apr)}%</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-sm">Total a pagar (30 dias):</span>
                <span className="font-medium">
                  {formatStakingNumber(parseFloat(amount || "0") + simulatedInterest)} {asset}
                </span>
              </div>
            </div>
          )}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button 
            onClick={handleConfirmBorrowing}
            disabled={!isCollateralEnough()}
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
