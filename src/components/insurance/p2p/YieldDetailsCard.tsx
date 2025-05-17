
import React from "react";
import { Separator } from "@/components/ui/separator";
import { TrendingUp } from "lucide-react";

interface YieldCalculation {
  apy: number;
  yield: number;
  fee: number;
  final: number;
}

interface YieldDetailsCardProps {
  yieldDetails: YieldCalculation;
}

export const YieldDetailsCard: React.FC<YieldDetailsCardProps> = ({ yieldDetails }) => {
  return (
    <div className="bg-muted/30 p-4 rounded-lg space-y-3">
      <h3 className="font-medium flex items-center gap-2">
        <TrendingUp className="h-4 w-4" />
        Rendimento Estimado
      </h3>
      
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>APY Estimado</span>
          <span>{yieldDetails.apy.toFixed(1)}%</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>Rendimento Anual</span>
          <span>${yieldDetails.yield.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>Taxa de Serviço (1%)</span>
          <span>${yieldDetails.fee.toFixed(2)}</span>
        </div>
        <Separator />
        <div className="flex justify-between font-medium">
          <span>Rendimento Final</span>
          <span>${yieldDetails.final.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
};
