
import { useState } from "react";
import { Asset, StakingPosition, LendingPosition, BorrowingPosition } from "@/types/wallet";
import { initialStakingPositions, initialLendingPositions, initialBorrowingPositions } from "../initialState";

export const usePortfolioState = () => {
  const [initialized, setInitialized] = useState(false);
  const [stakingPositions, setStakingPositions] = useState<StakingPosition[]>(initialStakingPositions);
  const [lendingPositions, setLendingPositions] = useState<LendingPosition[]>(initialLendingPositions);
  const [borrowingPositions, setBorrowingPositions] = useState<BorrowingPosition[]>(initialBorrowingPositions);

  return {
    initialized,
    setInitialized,
    stakingPositions,
    setStakingPositions,
    lendingPositions,
    setLendingPositions,
    borrowingPositions,
    setBorrowingPositions
  };
};
