
import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useWallet } from "@/contexts/WalletContext";
import { 
  getTokenAPR, 
  calculateProjectedCost 
} from "@/services/crypto/lending/lendingService";
import { 
  calculateRequiredCollateral,
  FIXED_LTV_RATIO
} from "@/services/crypto/ltvService";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { Spinner } from "../ui/spinner";

interface BorrowingActionDialogProps {
  token: string;
  open: boolean;
  onClose: () => void;
}

export function BorrowingActionDialog({
  token,
  open,
  onClose
}: BorrowingActionDialogProps) {
  const [amount, setAmount] = useState("");
  const [invalidAmount, setInvalidAmount] = useState(false);
  const [collateralAsset, setCollateralAsset] = useState("");
  const [collateralAmount, setCollateralAmount] = useState("");
  const [invalidCollateral, setInvalidCollateral] = useState(false);
  const [minRequiredCollateral, setMinRequiredCollateral] = useState(0);
  const [projectedCost, setProjectedCost] = useState(0);
  const [loading, setLoading] = useState(false);
  
  const { assets, createBorrowingPosition } = useWallet();
  const { prices } = useCryptoPrices();
  
  // Get APR for the token
  const apr = getTokenAPR(token);
  
  // Filter out the currently selected token from collateral options
  const collateralOptions = assets.filter(asset => 
    asset.symbol !== token && asset.amount > 0
  );
  
  // Set default collateral asset if available
  useEffect(() => {
    if (collateralOptions.length > 0 && !collateralAsset) {
      setCollateralAsset(collateralOptions[0].symbol);
    }
  }, [collateralOptions, collateralAsset]);
  
  // Find user's selected collateral asset
  const selectedCollateralAsset = assets.find(asset => asset.symbol === collateralAsset);
  const maxCollateral = selectedCollateralAsset?.amount || 0;
  
  // Calculate projected cost whenever amount changes
  useEffect(() => {
    const numAmount = parseFloat(amount) || 0;
    if (numAmount > 0) {
      const cost = calculateProjectedCost(numAmount, apr);
      setProjectedCost(cost);
    } else {
      setProjectedCost(0);
    }
  }, [amount, apr]);
  
  // Calculate minimum required collateral based on 45% LTV ratio
  useEffect(() => {
    const numAmount = parseFloat(amount) || 0;
    
    if (numAmount > 0 && collateralAsset && prices.length > 0) {
      const requiredCollateral = calculateRequiredCollateral(
        token,
        numAmount,
        collateralAsset,
        prices
      );
      
      setMinRequiredCollateral(requiredCollateral);
      
      // Update validation if collateral amount has been entered
      if (collateralAmount) {
        const numCollateral = parseFloat(collateralAmount);
        setInvalidCollateral(numCollateral < requiredCollateral || numCollateral > maxCollateral);
      }
    }
  }, [amount, collateralAsset, prices, token, maxCollateral, collateralAmount]);
  
  // Handle amount change
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Only allow numbers and one decimal point
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setAmount(value);
      setInvalidAmount(parseFloat(value) <= 0);
    }
  };
  
  // Handle collateral amount change
  const handleCollateralChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Only allow numbers and one decimal point
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setCollateralAmount(value);
      
      // Validate collateral amount against minimum required and max available
      const numValue = parseFloat(value) || 0;
      setInvalidCollateral(numValue < minRequiredCollateral || numValue > maxCollateral);
    }
  };
  
  // Handle min collateral button click (sets exactly the required amount)
  const handleMinCollateralClick = () => {
    if (minRequiredCollateral > 0 && minRequiredCollateral <= maxCollateral) {
      // Round up slightly to ensure we meet requirements
      const safeAmount = (minRequiredCollateral * 1.01).toFixed(6);
      setCollateralAmount(safeAmount);
      setInvalidCollateral(false);
    }
  };
  
  // Handle max collateral button click
  const handleMaxCollateralClick = () => {
    if (maxCollateral > 0) {
      setCollateralAmount(maxCollateral.toString());
      setInvalidCollateral(minRequiredCollateral > maxCollateral);
    }
  };
  
  // Handle confirm button click
  const handleConfirm = async () => {
    const numAmount = parseFloat(amount);
    const numCollateral = parseFloat(collateralAmount);
    
    if (isNaN(numAmount) || numAmount <= 0) {
      setInvalidAmount(true);
      return;
    }
    
    if (isNaN(numCollateral) || numCollateral < minRequiredCollateral || numCollateral > maxCollateral) {
      setInvalidCollateral(true);
      return;
    }
    
    setLoading(true);
    try {
      const success = await createBorrowingPosition(
        token,
        numAmount,
        apr,
        collateralAsset,
        numCollateral
      );
      
      if (success) {
        onClose();
      }
    } catch (error) {
      console.error("Error confirming borrowing:", error);
    } finally {
      setLoading(false);
    }
  };
  
  // Calculate collateral ratio (inverse of LTV)
  const calculateCollateralRatio = () => {
    const numAmount = parseFloat(amount) || 0;
    const numCollateral = parseFloat(collateralAmount) || 0;
    
    if (numAmount <= 0 || numCollateral <= 0) return 0;
    
    // Find prices
    const borrowPrice = prices.find(p => p.symbol === token)?.price || 0;
    const collateralPrice = prices.find(p => p.symbol === collateralAsset)?.price || 0;
    
    if (borrowPrice === 0 || collateralPrice === 0) return 0;
    
    const borrowValueUsd = numAmount * borrowPrice;
    const collateralValueUsd = numCollateral * collateralPrice;
    
    return (collateralValueUsd / borrowValueUsd) * 100;
  };
  
  const collateralRatio = calculateCollateralRatio();
  const fixedLtvPercentage = FIXED_LTV_RATIO * 100;
  const minCollateralRatio = (1 / FIXED_LTV_RATIO) * 100;
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tomar empréstimo de {token}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-2">
          {/* Loan amount */}
          <div className="space-y-2">
            <Label htmlFor="amount">Valor a tomar emprestado</Label>
            <Input
              id="amount"
              value={amount}
              onChange={handleAmountChange}
              placeholder={`0.00 ${token}`}
              className={invalidAmount ? "border-destructive" : ""}
            />
            {invalidAmount && (
              <p className="text-xs text-destructive">
                Insira um valor maior que zero.
              </p>
            )}
          </div>
          
          {/* Collateral selection */}
          <div className="space-y-2">
            <Label htmlFor="collateral-asset">Selecionar colateral</Label>
            <Select 
              value={collateralAsset} 
              onValueChange={setCollateralAsset}
              disabled={collateralOptions.length === 0}
            >
              <SelectTrigger id="collateral-asset">
                <SelectValue placeholder="Selecione um ativo" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {collateralOptions.map((asset) => (
                    <SelectItem key={asset.symbol} value={asset.symbol}>
                      {asset.symbol} ({asset.amount.toLocaleString()})
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            
            {collateralOptions.length === 0 && (
              <p className="text-xs text-destructive">
                Você não tem ativos disponíveis para usar como colateral.
              </p>
            )}
          </div>
          
          {/* Collateral amount */}
          {collateralAsset && (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="collateral-amount">Quantidade de colateral</Label>
                <span className="text-xs text-muted-foreground">
                  Disponível: {maxCollateral.toLocaleString()} {collateralAsset}
                </span>
              </div>
              <div className="flex space-x-2">
                <Input
                  id="collateral-amount"
                  value={collateralAmount}
                  onChange={handleCollateralChange}
                  placeholder={`0.00 ${collateralAsset}`}
                  className={invalidCollateral ? "border-destructive" : ""}
                />
                <div className="flex space-x-1">
                  <Button variant="outline" onClick={handleMinCollateralClick} type="button" size="sm">
                    Min
                  </Button>
                  <Button variant="outline" onClick={handleMaxCollateralClick} type="button" size="sm">
                    Max
                  </Button>
                </div>
              </div>
              {invalidCollateral && (
                <p className="text-xs text-destructive">
                  {parseFloat(collateralAmount) < minRequiredCollateral
                    ? `Colateral mínimo: ${minRequiredCollateral.toFixed(6)} ${collateralAsset} (LTV de ${fixedLtvPercentage}%)`
                    : "Saldo insuficiente."}
                </p>
              )}
              {!invalidCollateral && parseFloat(collateralAmount) > 0 && (
                <p className="text-xs text-muted-foreground">
                  Colateral mínimo: {minRequiredCollateral.toFixed(6)} {collateralAsset}
                </p>
              )}
            </div>
          )}
          
          {/* Loan details */}
          <div className="p-4 bg-muted rounded-md space-y-3">
            <div className="flex justify-between">
              <span className="text-sm">LTV (Loan-to-Value)</span>
              <span className="text-sm font-medium">{fixedLtvPercentage}% (fixo)</span>
            </div>
            {collateralRatio > 0 && (
              <div className="flex justify-between">
                <span className="text-sm">Razão de colateral</span>
                <span className="text-sm font-medium">
                  {collateralRatio.toFixed(2)}% 
                  {collateralRatio < minCollateralRatio ? " ❌" : " ✅"}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-sm">APR</span>
              <span className="text-sm font-medium">{apr}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Custo projetado (1 ano)</span>
              <span className="text-sm font-medium">
                +{projectedCost.toLocaleString()} {token}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Total a pagar após 1 ano</span>
              <span className="text-sm font-medium">
                {(parseFloat(amount) || 0 + projectedCost).toLocaleString()} {token}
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
            disabled={invalidAmount || amount === "" || 
                    invalidCollateral || collateralAmount === "" || 
                    !collateralAsset || loading}>
            {loading && <Spinner className="mr-2 h-4 w-4" />}
            {loading ? "Processando..." : "Confirmar operação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
