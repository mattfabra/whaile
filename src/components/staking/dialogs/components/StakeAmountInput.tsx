
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";

interface StakeAmountInputProps {
  selectedAsset: string;
  amount: string;
  setAmount: (amount: string) => void;
  maxAmount: number;
  percentage: number;
  setPercentage: (percentage: number) => void;
  effectiveAmount: number;
  calculateUsdValue: (amount: number) => number;
}

export const StakeAmountInput: React.FC<StakeAmountInputProps> = ({
  selectedAsset,
  amount,
  setAmount,
  maxAmount,
  percentage,
  setPercentage,
  effectiveAmount,
  calculateUsdValue
}) => {
  return (
    <div>
      <div className="flex justify-between mb-2">
        <Label htmlFor="stake-amount">Quantidade para Stake</Label>
        <span className="text-sm text-muted-foreground">
          Disponível: {formatStakingNumber(maxAmount)} {selectedAsset}
        </span>
      </div>
      
      <div className="flex gap-2">
        <Input
          id="stake-amount"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="flex-1"
        />
        <Button variant="outline" disabled>
          {selectedAsset}
        </Button>
      </div>
      
      {effectiveAmount > 0 && (
        <div className="text-xs text-muted-foreground mt-1">
          ≈ ${formatStakingNumber(calculateUsdValue(effectiveAmount))} USD
        </div>
      )}
      
      <div className="mt-4">
        <div className="flex justify-between mb-2">
          <span className="text-sm">{percentage}%</span>
        </div>
        
        <Slider
          value={[percentage]}
          onValueChange={(values) => setPercentage(values[0])}
          min={0}
          max={100}
          step={1}
          className="my-4"
        />
        
        <div className="flex justify-between">
          <Button 
            variant="outline"
            size="sm"
            onClick={() => setPercentage(25)}
          >
            25%
          </Button>
          <Button 
            variant="outline"
            size="sm"
            onClick={() => setPercentage(50)}
          >
            50%
          </Button>
          <Button 
            variant="outline"
            size="sm"
            onClick={() => setPercentage(75)}
          >
            75%
          </Button>
          <Button 
            variant="outline"
            size="sm"
            onClick={() => setPercentage(100)}
          >
            Max
          </Button>
        </div>
      </div>
    </div>
  );
};
