
import React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

interface CoverageAmountInputProps {
  coverageAmount: string;
  setCoverageAmount: (value: string) => void;
}

export function CoverageAmountInput({ coverageAmount, setCoverageAmount }: CoverageAmountInputProps) {
  return (
    <div className="space-y-3">
      <Label htmlFor="coverage-amount" className="text-base font-medium">
        Valor de Cobertura (USD)
      </Label>
      <Input
        id="coverage-amount"
        type="number"
        placeholder="Ex: 10000"
        value={coverageAmount}
        onChange={(e) => setCoverageAmount(e.target.value)}
      />
      <p className="text-xs text-muted-foreground">
        Insira o valor total em USD que você deseja proteger
      </p>
    </div>
  );
}
