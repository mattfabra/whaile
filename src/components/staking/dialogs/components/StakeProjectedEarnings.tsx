
import React from "react";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";

interface StakeProjectedEarningsProps {
  dynamicApy: number;
  lockPeriod: number;
  projectedEarnings: number;
  selectedAsset: string;
}

export const StakeProjectedEarnings: React.FC<StakeProjectedEarningsProps> = ({
  dynamicApy,
  lockPeriod,
  projectedEarnings,
  selectedAsset
}) => {
  return (
    <div className="p-4 bg-muted rounded-lg space-y-3 mt-4">
      <div className="flex justify-between">
        <span className="text-sm">Rendimento Anual (APY)</span>
        <span className="font-semibold text-success">{formatStakingNumber(dynamicApy)}%</span>
      </div>
      
      <div className="flex justify-between">
        <span className="text-sm">Ganhos Projetados ({lockPeriod} dias)</span>
        <span className="font-semibold">
          {formatStakingNumber(projectedEarnings)} {selectedAsset}
        </span>
      </div>
      
      <div className="text-xs text-muted-foreground">
        Rendimentos projetados são estimativas e podem variar com condições de mercado
      </div>
    </div>
  );
};
