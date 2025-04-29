
import React from "react";
import { StakingPoolItem } from "./StakingPoolItem";
import { CryptoPrice } from "@/services/crypto/types";

interface StakingPool {
  symbol: string;
  name: string;
  apy: string;
  isHeld: boolean;
  userAmount: number;
  isFixedCoin: boolean;
}

interface StakingPoolListProps {
  pools: StakingPool[];
  onStake: (symbol: string) => void;
  prices?: CryptoPrice[];
  isCompact?: boolean;
}

export const StakingPoolList: React.FC<StakingPoolListProps> = ({ 
  pools, 
  onStake, 
  prices,
  isCompact = false 
}) => {
  return (
    <div className="space-y-4">
      {pools.map((pool, i) => (
        <StakingPoolItem
          key={i}
          symbol={pool.symbol}
          apy={pool.apy}
          isHeld={pool.isHeld}
          userAmount={pool.userAmount}
          onStake={onStake}
          prices={prices}
          isCompact={isCompact}
        />
      ))}
    </div>
  );
};
