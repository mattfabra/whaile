
import React from "react";
import { Input } from "@/components/ui/input";
import { DollarSign } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface CoverageInputSectionProps {
  coverageAmount: string;
  setCoverageAmount: (value: string) => void;
  premiumDetails: {
    blockchain: number;
    p2p: number;
    discount: number;
    total: number;
  };
}

export const CoverageInputSection: React.FC<CoverageInputSectionProps> = ({
  coverageAmount,
  setCoverageAmount,
  premiumDetails
}) => {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium">Valor a proteger (USD)</label>
        <div className="relative">
          <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="number"
            value={coverageAmount}
            onChange={(e) => setCoverageAmount(e.target.value)}
            className="pl-10"
            placeholder="Digite o valor que deseja proteger"
          />
        </div>
      </div>
      
      <Separator className="my-4" />
      
      <div className="bg-muted/30 p-4 rounded-lg space-y-3">
        <h3 className="font-medium">Prêmio Calculado</h3>
        
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Blockchain Insurance (5%)</span>
            <span>${premiumDetails.blockchain.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>P2P Insurance (3%)</span>
            <span>${premiumDetails.p2p.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm text-green-500 font-medium">
            <span>Desconto Full Pack (-10%)</span>
            <span>-${premiumDetails.discount.toFixed(2)}</span>
          </div>
          <Separator />
          <div className="flex justify-between font-medium">
            <span>Total a pagar</span>
            <span>${premiumDetails.total.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
