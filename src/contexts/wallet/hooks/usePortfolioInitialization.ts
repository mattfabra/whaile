
import { useState } from "react";
import { StakingPosition } from "@/types/wallet";
import { initialStakingPositions } from "../initialState";

export const usePortfolioInitialization = () => {
  const [initialized, setInitialized] = useState(false);
  const [stakingPositions, setStakingPositions] = useState<StakingPosition[]>(initialStakingPositions);

  return {
    initialized,
    setInitialized,
    stakingPositions,
    setStakingPositions
  };
};
