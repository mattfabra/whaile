
import { useAssetOperations } from "../operations";
import { useStakingOperations } from "../useStakingOperations";
import { StakingPosition } from "@/types/wallet";

export const useWalletOperations = (
  initialAssets: any[] = [], 
  initialBalance: number = 0,
  initialStakingPositions: StakingPosition[] = []
) => {
  const assetOps = useAssetOperations(initialAssets, initialBalance);
  
  const stakingOps = useStakingOperations(
    initialStakingPositions, 
    assetOps.assets, 
    assetOps.setAssets
  );

  return {
    assetOps,
    stakingOps
  };
};
