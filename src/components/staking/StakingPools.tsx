
import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { stakingConfig } from "./config";

interface StakingPoolsProps {
  onStake: (symbol: string) => void;
  isCompact?: boolean;
}

export const StakingPools: React.FC<StakingPoolsProps> = ({ 
  onStake, 
  isCompact = false 
}) => {
  // Se for compacto, mostrar apenas os primeiros 2 pools
  const poolsToDisplay = isCompact 
    ? stakingConfig.stakingPools.slice(0, 2) 
    : stakingConfig.stakingPools;

  return (
    <Card className={`p-4 bg-muted/50 ${isCompact ? 'max-h-[300px] overflow-y-auto' : ''}`}>
      <h3 className="font-medium mb-2">
        {isCompact ? "Opções de Staking" : "Pools Disponíveis"}
      </h3>
      <div className="space-y-4">
        {poolsToDisplay.map((pool, i) => (
          <div key={i} className={`flex items-center justify-between p-2 bg-background rounded-lg ${isCompact ? 'p-3' : ''}`}>
            <div>
              <p className="font-medium">{pool.name}</p>
              <p className="text-sm text-muted-foreground">TVL: {pool.tvl}</p>
            </div>
            <div className="text-right">
              <p className="text-success font-medium">{pool.apy} APY</p>
              <Button 
                size="sm" 
                variant={isCompact ? "default" : "outline"}
                className="mt-1"
                onClick={() => onStake(pool.symbol)}
              >
                Stake
              </Button>
            </div>
          </div>
        ))}
        
        {isCompact && stakingConfig.stakingPools.length > 2 && (
          <div className="text-center text-xs text-muted-foreground mt-2">
            +{stakingConfig.stakingPools.length - 2} outras opções disponíveis
          </div>
        )}
      </div>
    </Card>
  );
};
