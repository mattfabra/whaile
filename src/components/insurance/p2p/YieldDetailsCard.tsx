
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { YieldCalculation } from "@/hooks/insurance/useP2PInsurance";

interface YieldDetailsCardProps {
  yieldDetails: YieldCalculation;
}

export const YieldDetailsCard: React.FC<YieldDetailsCardProps> = ({ yieldDetails }) => {
  return (
    <Card>
      <CardContent className="pt-4">
        <h3 className="text-sm font-medium mb-3">Detalhes do Rendimento Estimado</h3>
        
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">APY</span>
            <span className="font-medium">{yieldDetails.apy.toFixed(2)}%</span>
          </div>
          
          <div className="grid grid-cols-2 gap-2 text-xs border-t pt-2">
            <div className="space-y-2">
              <div>
                <span className="text-muted-foreground">Diário</span>
                <p className="font-medium">${yieldDetails.daily.toFixed(2)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Semanal</span>
                <p className="font-medium">${yieldDetails.weekly.toFixed(2)}</p>
              </div>
            </div>
            <div className="space-y-2">
              <div>
                <span className="text-muted-foreground">Mensal</span>
                <p className="font-medium">${yieldDetails.monthly.toFixed(2)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Anual</span>
                <p className="font-medium">${yieldDetails.annual.toFixed(2)}</p>
              </div>
            </div>
          </div>
          
          <div className="border-t pt-2">
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm text-muted-foreground">Rendimento Anual</span>
              <span className="font-medium text-green-600">${yieldDetails.yield.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm text-muted-foreground">Taxa de Serviço (1%)</span>
              <span className="font-medium text-red-500">-${yieldDetails.fee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center pt-1 border-t">
              <span className="text-sm font-medium">Rendimento Líquido</span>
              <span className="font-medium text-green-600">${yieldDetails.final.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
