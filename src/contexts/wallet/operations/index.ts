
import { useUtilityOperations } from "./utilityOperations";
import { useBuyOperations } from "./buyOperations";
import { useSellOperations } from "./sellOperations";
import { Asset } from "@/types/wallet";
import { AssetOperationsReturn } from "./types";

export const useAssetOperations = (initialAssets: Asset[], initialBalance: number): AssetOperationsReturn => {
  const {
    assets,
    setAssets,
    balance,
    setBalance,
    transactions,
    setTransactions,
    addFunds,
    clearChartCache
  } = useUtilityOperations(initialAssets, initialBalance);
  
  const { buyAsset, addAssetDirectly } = useBuyOperations(assets, setAssets, transactions, setTransactions);
  const { sellAsset } = useSellOperations(assets, setAssets, transactions, setTransactions);
  
  return {
    assets,
    setAssets,
    balance,
    setBalance,
    transactions,
    addFunds,
    buyAsset,
    sellAsset,
    addAssetDirectly
  };
};

export { clearChartCache } from "./utilityOperations";
