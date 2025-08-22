
import React from "react";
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

interface BorrowingFormInputsProps {
  token: string;
  amount: string;
  invalidAmount: boolean;
  collateralAsset: string;
  collateralAmount: string;
  invalidCollateral: boolean;
  minRequiredCollateral: number;
  maxCollateral: number;
  collateralOptions: Array<{ symbol: string; amount: number }>;
  onAmountChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCollateralAssetChange: (value: string) => void;
  onCollateralChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onMinCollateralClick: () => void;
  onMaxCollateralClick: () => void;
}

export function BorrowingFormInputs({
  token,
  amount,
  invalidAmount,
  collateralAsset,
  collateralAmount,
  invalidCollateral,
  minRequiredCollateral,
  maxCollateral,
  collateralOptions,
  onAmountChange,
  onCollateralAssetChange,
  onCollateralChange,
  onMinCollateralClick,
  onMaxCollateralClick
}: BorrowingFormInputsProps) {
  const fixedLtvPercentage = 45; // FIXED_LTV_RATIO * 100

  return (
    <div className="space-y-4 py-2">
      {/* Loan amount */}
      <div className="space-y-2">
        <Label htmlFor="amount">Valor a tomar emprestado</Label>
        <Input
          id="amount"
          value={amount}
          onChange={onAmountChange}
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
          onValueChange={onCollateralAssetChange}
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
        
        {/* Dynamic LTV Warning */}
        {token && parseFloat(amount) > 0 && collateralAsset && (
          <div className="bg-muted/50 p-3 rounded-lg border">
            <div className="space-y-2">
              <div className="text-sm">
                <span className="text-muted-foreground">Para tomar </span>
                <span className="font-medium text-primary">{amount} {token}</span>
                <span className="text-muted-foreground"> emprestado, você precisa de pelo menos </span>
                <span className="font-medium text-primary">{minRequiredCollateral.toFixed(4)} {collateralAsset}</span>
                <span className="text-muted-foreground"> em colateral (LTV 66%)</span>
              </div>
              {parseFloat(collateralAmount) > 0 && (
                <div className={`text-sm font-medium ${
                  parseFloat(collateralAmount) >= minRequiredCollateral 
                    ? 'text-green-600' 
                    : 'text-red-600'
                }`}>
                  {parseFloat(collateralAmount) >= minRequiredCollateral 
                    ? '✅ Colateral suficiente para garantir o empréstimo'
                    : '⚠️ Colateral insuficiente. Aumente o valor para garantir o empréstimo'
                  }
                </div>
              )}
            </div>
          </div>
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
              onChange={onCollateralChange}
              placeholder={`0.00 ${collateralAsset}`}
              className={invalidCollateral ? "border-destructive" : ""}
            />
            <div className="flex space-x-1">
              <Button variant="outline" onClick={onMinCollateralClick} type="button" size="sm">
                Min
              </Button>
              <Button variant="outline" onClick={onMaxCollateralClick} type="button" size="sm">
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
    </div>
  );
}
