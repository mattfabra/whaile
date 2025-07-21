
import React from "react";
import { BuySellCryptoDropdown } from "./BuySellCryptoDropdown";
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
  <div className="space-y-5 md:space-y-4">
    <div className="space-y-3 md:space-y-2">
      <Label htmlFor="crypto-selector" className="text-sm font-medium">
        {isBuying ? "Quero comprar:" : "Quero vender:"}
      </Label>
      <div className="dropdown-container">
        <BuySellCryptoDropdown
          selectedCrypto={selectedCrypto}
          setSelectedCrypto={setSelectedCrypto}
          excludeSymbols={["USDT"]}
        />
      </div>
    </div>
    <div className="space-y-3 md:space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor="amount" className="text-sm font-medium">Quantidade</Label>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onMaxClick}
          className="h-8 px-3 text-xs min-h-[32px] hover:bg-accent/80"
        >
          MAX
        </Button>
      </div>
      <div className="space-y-2">
        <Input
          id="amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0,00"
          className="text-right h-12 md:h-10 text-base md:text-sm"
        />
        <div className="flex justify-between text-xs text-muted-foreground px-1">
          <span>
            Saldo disponível: {formatCurrency(fromBalance, isBuying ? 2 : 8)} {isBuying ? "USDT" : selectedCrypto}
          </span>
        </div>
      </div>
    </div>
  </div>
);
