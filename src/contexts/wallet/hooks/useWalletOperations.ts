
import { useAssetOperations } from "../operations";
import { useStakingOperations } from "../useStakingOperations";
import { useLendingOperations } from "../useLendingOperations";
import { useBorrowingOperations } from "../useBorrowingOperations";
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
  
  const lendingOps = useLendingOperations(
    [], 
    assetOps.assets, 
    assetOps.setAssets
  );
  
  const borrowingOps = useBorrowingOperations(
    [],
    assetOps.assets,
    assetOps.setAssets
  );

  return {
    assetOps,
    stakingOps,
    lendingOps,
    borrowingOps
  };
};
