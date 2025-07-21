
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
}

export const SwapAmountInput: React.FC<SwapAmountInputProps> = ({
  amount,
  balance,
  onAmountChange,
  onMaxClick,
  disabled,
  cryptoSymbol
}) => (
  <div className="space-y-3 md:space-y-2">
    <div className="flex items-center justify-between">
      <label htmlFor="amount" className="text-sm font-medium">Quantidade</label>
      <Button 
        variant="ghost" 
        size="sm" 
        className="h-8 px-3 text-xs min-h-[32px] hover:bg-accent/80" 
        onClick={onMaxClick} 
        disabled={disabled}
      >
        MAX
      </Button>
    </div>
    <div className="space-y-2">
      <Input
        id="amount"
        value={amount}
        onChange={(e) => onAmountChange(e.target.value)}
        placeholder="0,00"
        className="text-right h-12 md:h-10 text-base md:text-sm"
        disabled={disabled}
      />
      <div className="flex justify-between text-xs text-muted-foreground px-1">
        <span>
          Saldo disponível: {formatCurrency(balance, 8)} {cryptoSymbol}
        </span>
      </div>
    </div>
  </div>
);
