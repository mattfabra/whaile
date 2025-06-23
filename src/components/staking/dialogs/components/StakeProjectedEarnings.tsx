
import React from "react";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";

interface StakeProjectedEarningsProps {
  dynamicApy: number;
  lockPeriod: number;
  projectedEarnings: number;
  selectedAsset: string;
  effectiveAmount: number;
}

export const StakeProjectedEarnings: React.FC<StakeProjectedEarningsProps> = ({
  dynamicApy,
  lockPeriod,
  projectedEarnings,
  selectedAsset,
  effectiveAmount
}) => {
  console.log(`🎯 StakeProjectedEarnings render - Amount: ${effectiveAmount}, APY: ${dynamicApy}%, Earnings: ${projectedEarnings}`);
  
  return (
    <div className="p-4 bg-muted rounded-lg space-y-3 mt-4">
      <div className="flex justify-between">
        <span className="text-sm">Rendimento Anual (APY)</span>
        <span className="font-semibold text-success">
          {formatStakingNumber(dynamicApy)}%
        </span>
      </div>
      
      <div className="flex justify-between">
        <span className="text-sm">Ganhos Projetados ({lockPeriod} dias)</span>
        <span className="font-semibold text-green-600">
          +{formatStakingNumber(projectedEarnings)} {selectedAsset}
        </span>
      </div>
      
      {effectiveAmount > 0 && (
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Total após {lockPeriod} dias</span>
          <span className="font-medium">
            {formatStakingNumber(effectiveAmount + projectedEarnings)} {selectedAsset}
          </span>
        </div>
      )}
      
      <div className="text-xs text-muted-foreground">
        {effectiveAmount > 0 
          ? "Rendimentos projetados são estimativas e podem variar com condições de mercado"
          : "Digite uma quantidade para ver os ganhos projetados"
        }
      </div>
    </div>
  );
};
