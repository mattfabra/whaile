
import React from "react";
import { Shield, Info, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useInsurancePortfolio } from "@/hooks/useInsurancePortfolio";
import { formatBrazilianCurrency } from "./utils/formatters";

export const InsuredAssets: React.FC = () => {
  const { insuredAssets, totalInsuredValue, hasActiveInsurance, getRiskTypeLabel } = useInsurancePortfolio();

  if (!hasActiveInsurance) {
    return null;
  }

  return (
    <div className="mt-4 pt-4 border-t border-border">
      <div className="flex items-center gap-2 mb-3">
        <Shield className="h-4 w-4 text-green-500" />
        <span className="font-medium text-sm">Ativos com Seguro Ativo</span>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-3 w-3 text-muted-foreground" />
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">Estes valores estão protegidos por seguros ativos e contribuições P2P</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      
      <div className="space-y-2">
        {insuredAssets.map((asset, index) => (
          <div 
            key={`${asset.policyId}-${index}`}
            className="flex items-center justify-between p-2 bg-green-500/5 rounded-lg border border-green-500/20"
          >
            <div className="flex items-center gap-2">
              {asset.type.includes('P2P') ? (
                <Users className="h-3 w-3 text-blue-500" />
              ) : (
                <Shield className="h-3 w-3 text-green-500" />
              )}
              <span className="text-sm">
                {formatBrazilianCurrency(asset.amount)} USDT {asset.type.includes('P2P') ? 'em contribuição' : 'protegidos'}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Badge 
                variant="outline" 
                className={`text-xs ${
                  asset.type.includes('P2P') 
                    ? 'bg-blue-500/10 text-blue-600 border-blue-500/30' 
                    : 'bg-green-500/10 text-green-600 border-green-500/30'
                }`}
              >
                {asset.type}
              </Badge>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Badge variant="secondary" className="text-xs">
                      {getRiskTypeLabel(asset.riskType)}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">
                      {asset.type.includes('P2P') ? 'Tipo de contribuição' : 'Tipo de risco coberto'}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        ))}
        
        {insuredAssets.length > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-green-500/20">
            <span className="text-sm font-medium">Total Segurado/Contribuído:</span>
            <span className="text-sm font-bold text-green-600">
              {formatBrazilianCurrency(totalInsuredValue)} USDT
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
