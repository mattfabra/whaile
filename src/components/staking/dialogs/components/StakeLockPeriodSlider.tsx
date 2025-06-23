
import React from "react";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";

interface StakeLockPeriodSliderProps {
  lockPeriod: number;
  setLockPeriod: (period: number) => void;
}

export const StakeLockPeriodSlider: React.FC<StakeLockPeriodSliderProps> = ({
  lockPeriod,
  setLockPeriod
}) => {
  return (
    <div>
      <Label htmlFor="lock-period">Período de Bloqueio (Dias)</Label>
      <div className="flex items-center mt-2">
        <Slider
          id="lock-period"
          value={[lockPeriod]}
          onValueChange={(values) => setLockPeriod(values[0])}
          min={1}
          max={365}
          step={1}
          className="flex-1 mr-4"
        />
        <span className="w-12 text-right">{lockPeriod}</span>
      </div>
      <div className="text-xs text-muted-foreground mt-1">
        Períodos mais longos oferecem APY maior
      </div>
    </div>
  );
};
