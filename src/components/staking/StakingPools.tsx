
import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { stakingConfig } from "./config";

interface StakingPoolsProps {
  onStake: (symbol: string) => void;
}

export const StakingPools: React.FC<StakingPoolsProps> = ({ onStake }) => {
  return (
    <Card className="p-4 bg-muted/50">
      <h3 className="font-medium mb-2">Available Pools</h3>
      <div className="space-y-4">
        {stakingConfig.stakingPools.map((pool, i) => (
          <div key={i} className="flex items-center justify-between p-2 bg-background rounded-lg">
            <div>
              <p className="font-medium">{pool.name}</p>
              <p className="text-sm text-muted-foreground">TVL: {pool.tvl}</p>
            </div>
            <div className="text-right">
              <p className="text-success font-medium">{pool.apy} APY</p>
              <Button 
                size="sm" 
                variant="outline" 
                className="mt-1"
                onClick={() => onStake(pool.symbol)}
              >
                Stake
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
