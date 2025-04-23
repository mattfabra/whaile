
import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface AmountInputProps {
  amount: string;
  setAmount: (amount: string) => void;
  calculatedValue: string | null;
  maxAmount: number;
  onMaxClick: () => void;
  selectedCrypto: string;
  tradeType: "buy" | "sell" | "swap";
  usdtBalance: number; // mantido para compat, mas não usado
  usdtSpendAmount: string; // mantido para compat, mas não usado
  setUsdtSpendAmount: (amount: string) => void; // mantido para compat, mas não usado
  cryptoPrice: number;
  userBalance: number; // novo prop: saldo da moeda selecionada
}

export const AmountInput: React.FC<AmountInputProps> = ({
  amount,
  setAmount,
  maxAmount,
  onMaxClick,
  selectedCrypto,
  tradeType,
  cryptoPrice,
  calculatedValue,
  userBalance
}) => {
  // Novo handler: input universal para qualquer moeda selecionada
  const handleAmountChange = (value: string) => {
    setAmount(value);
  };

  return (
    <div className="space-y-6">
      {/* Input universal - quantia da moeda selecionada */}
      <div className="relative">
        <label className="text-sm text-muted-foreground mb-2 block">
          Quantidade a negociar
        </label>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Input
              type="number"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
              className="pr-16"
              placeholder="0.00"
              min="0"
              step="any"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              {selectedCrypto}
            </span>
          </div>
          <Button
            onClick={onMaxClick}
            variant="outline"
            size="sm"
            className="shrink-0 h-10 px-3"
            type="button"
          >
            MAX
          </Button>
        </div>
        {/* Mostra saldo disponível da moeda selecionada */}
        <div className="text-xs text-muted-foreground mt-1">
          Saldo disponível: {userBalance?.toLocaleString(undefined, {maximumFractionDigits: 8})} {selectedCrypto}
        </div>
      </div>

      {/* Mostra valor estimado em USDT se aplicável */}
      {calculatedValue && (
        <div className="text-xs text-muted-foreground mt-2 text-right">
          ≈ {calculatedValue}
        </div>
      )}

      {/* Valor atual do preço */}
      {selectedCrypto && cryptoPrice > 0 && (
        <div className="text-sm text-muted-foreground mt-2">
          Preço atual: 1 {selectedCrypto} = ${cryptoPrice.toLocaleString()} USDT
        </div>
      )}
    </div>
  );
};
