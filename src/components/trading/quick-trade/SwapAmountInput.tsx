
import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "../utils/formatters";

interface SwapAmountInputProps {
  amount: string;
  balance: number;
  onAmountChange: (val: string) => void;
  onMaxClick: () => void;
  disabled?: boolean;
  cryptoSymbol: string;
  extraActions?: React.ReactNode;
}

export const SwapAmountInput: React.FC<SwapAmountInputProps> = ({
  amount,
  balance,
  onAmountChange,
  onMaxClick,
  disabled,
  cryptoSymbol,
  extraActions,
}) => (
  <div>
    <div className="flex items-center justify-between">
      <label htmlFor="amount" className="text-sm font-medium">Quantidade</label>
      <div className="flex items-center gap-1">
        {extraActions}
        <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={onMaxClick} disabled={disabled}>
          MAX
        </Button>
      </div>
    </div>
    <div className="mt-1.5">
      <Input
        id="amount"
        value={amount}
        onChange={(e) => onAmountChange(e.target.value)}
        placeholder="0,00"
        className="text-right"
        disabled={disabled}
      />
      <div className="flex justify-between mt-1 text-xs text-muted-foreground">
        <span>
          Saldo disponível: {formatCurrency(balance, 8)} {cryptoSymbol}
        </span>
      </div>
    </div>
  </div>
);
