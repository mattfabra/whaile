
import { useAssetOperations } from "../operations";
import { useStakingOperations } from "../useStakingOperations";
import { useLendingOperations } from "../useLendingOperations";
import { useBorrowingOperations } from "../useBorrowingOperations";

export const useWalletOperations = (initialAssets: any[] = [], initialBalance: number = 0) => {
  const assetOps = useAssetOperations(initialAssets, initialBalance);
  
  const stakingOps = useStakingOperations(
    initialAssets, 
    assetOps.assets, 
    assetOps.setAssets
  );
  
  const lendingOps = useLendingOperations(
    initialAssets, 
    assetOps.assets, 
    assetOps.setAssets
  );
  
  const borrowingOps = useBorrowingOperations(
    initialAssets,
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
