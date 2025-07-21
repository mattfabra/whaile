
import React from "react";
import { Label } from "@/components/ui/label";
import { CryptoDropdown } from "./CryptoDropdown";

interface SwapCryptoSelectorProps {
  label: string;
  value: string;
  onChange: (symbol: string) => void;
  excludeSymbols?: string[];
}

export const SwapCryptoSelector: React.FC<SwapCryptoSelectorProps> = ({
  label,
  value,
  onChange,
  excludeSymbols = [],
}) => (
  <div className="space-y-3 md:space-y-2">
    <Label className="text-sm font-medium">{label}</Label>
    <div className="dropdown-container">
      <CryptoDropdown 
        value={value} 
        onChange={onChange} 
        excludeSymbols={excludeSymbols} 
        placeholder={label === "De:" ? "Selecione moeda para vender" : "Selecione moeda para receber"}
      />
    </div>
  </div>
);
