
import React from "react";
import { Card } from "@/components/ui/card";
import { Shield, Users } from "lucide-react";

interface PremiumsSummary {
  blockchain: string;
  p2p: string;
  discount: string;
  total: string;
}

interface CostSummaryProps {
  premiums: PremiumsSummary;
}

export function CostSummary({ premiums }: CostSummaryProps) {
  return (
    <Card className="p-4 bg-muted/30 border border-border">
      <h3 className="font-medium mb-3">Resumo de Custos</h3>
      <div className="space-y-2">
        <div className="flex justify-between">
          <div className="flex items-center">
            <Shield className="h-4 w-4 text-primary mr-2" />
            <span className="text-sm">Blockchain Insurance (5%)</span>
          </div>
          <span>${premiums.blockchain}</span>
        </div>
        <div className="flex justify-between">
          <div className="flex items-center">
            <Users className="h-4 w-4 text-indigo-500 mr-2" />
            <span className="text-sm">P2P Insurance (3%)</span>
          </div>
          <span>${premiums.p2p}</span>
        </div>
        <div className="flex justify-between text-success font-medium">
          <span>Desconto Full Pack (10%)</span>
          <span>-${premiums.discount}</span>
        </div>
        <div className="border-t pt-2 mt-2">
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span>${premiums.total}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
