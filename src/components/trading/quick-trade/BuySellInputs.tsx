
import React from "react";
import { CryptoSelector } from "./CryptoSelector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "../utils/formatters";

interface BuySellInputsProps {
  isBuying: boolean;
  amount: string;
  setAmount: (v: string) => void;
  onMaxClick: () => void;
  selectedCrypto: string;
  setSelectedCrypto: (symbol: string) => void;
  fromBalance: number;
}

export const BuySellInputs: React.FC<BuySellInputsProps> = ({
  isBuying,
  amount,
  setAmount,
  onMaxClick,
  selectedCrypto,
  setSelectedCrypto,
  fromBalance,
}) => (
  <div className="space-y-4">
    <div>
      <Label htmlFor="crypto-selector">
        {isBuying ? "Quero comprar:" : "Quero vender:"}
      </Label>
      <CryptoSelector
        selectedCrypto={selectedCrypto}
        onSelectCrypto={setSelectedCrypto}
        excludeSymbols={["USDT"]} // Exclude USDT from options
      />
    </div>
    <div>
      <div className="flex items-center justify-between">
        <Label htmlFor="amount">Quantidade</Label>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onMaxClick}
          className="h-6 px-2 text-xs"
        >
          MAX
        </Button>
      </div>
      <div className="mt-1.5">
        <Input
          id="amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0,00"
          className="text-right"
        />
        <div className="flex justify-between mt-1 text-xs text-muted-foreground">
          <span>
            Saldo disponível: {formatCurrency(fromBalance, isBuying ? 2 : 8)} {isBuying ? "USDT" : selectedCrypto}
          </span>
        </div>
      </div>
    </div>
  </div>
);
