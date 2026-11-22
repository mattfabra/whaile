
import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

interface LendingAmountInputProps {
  amount: string;
  handleAmountChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  invalidAmount: boolean;
  maxAmount: number;
  token: string;
  handleMaxClick: () => void;
  amountUSD: number;
  formattedAmountUSD: string;
}

export function LendingAmountInput({
  amount,
  handleAmountChange,
  invalidAmount,
  maxAmount,
  token,
  handleMaxClick,
  amountUSD,
  formattedAmountUSD
}: LendingAmountInputProps) {
  const formatNumber = (value: number): string => {
    return value.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  return (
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
          {parseFloat(amount) <= 0 ? "Insira um valor maior que zero." : `Saldo insuficiente de ${token} para emprestar.`}
        </p>
      )}
    </div>
  );
}
