
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, TrendingUp, Users, AlertTriangle } from "lucide-react";
import { InsurancePool } from "@/services/insurance/types";

interface PoolSelectorCardProps {
  pool: InsurancePool;
  isSelected: boolean;
  onClick: () => void;
}

export const PoolSelectorCard: React.FC<PoolSelectorCardProps> = ({
  pool,
  isSelected,
  onClick
}) => {
  const getRiskColor = (score: number) => {
    if (score >= 7) return "bg-red-100 text-red-800 border-red-200";
    if (score >= 4) return "bg-yellow-100 text-yellow-800 border-yellow-200";
    return "bg-green-100 text-green-800 border-green-200";
  };

  const getRiskLabel = (score: number) => {
    if (score >= 7) return "Alto Risco";
    if (score >= 4) return "Risco Médio";
    return "Baixo Risco";
  };

  return (
    <Card 
      className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
        isSelected 
          ? "ring-2 ring-primary bg-primary/5" 
          : "hover:bg-muted/30"
      }`}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-semibold text-sm leading-tight">{pool.name}</h3>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={`text-xs px-2 py-0.5 ${getRiskColor(pool.riskScore)}`}>
                  {getRiskLabel(pool.riskScore)}
                </Badge>
              </div>
            </div>
            {isSelected && (
              <div className="ml-2">
                <div className="w-2 h-2 bg-primary rounded-full" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-green-600">
                <TrendingUp className="h-3 w-3" />
                <span className="font-medium">{pool.averageAPY}%</span>
              </div>
              <span className="text-muted-foreground">APY</span>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-blue-600">
                <Users className="h-3 w-3" />
                <span className="font-medium">{pool.activeContributors}</span>
              </div>
              <span className="text-muted-foreground">Usuários</span>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-purple-600">
                <Shield className="h-3 w-3" />
                <span className="font-medium">${(pool.totalValue / 1000000).toFixed(1)}M</span>
              </div>
              <span className="text-muted-foreground">Total</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
