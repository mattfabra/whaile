
import { Asset, Transaction } from "@/types/wallet";

export interface AssetOperationsReturn {
  assets: Asset[];
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>;
  balance: number;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  transactions: Transaction[];
  addFunds: (amount: number) => void;
  buyAsset: (symbol: string, name: string, amount: number, price: number) => boolean;
  sellAsset: (symbol: string, amount: number, price: number) => boolean;
  addAssetDirectly: (symbol: string, name: string, amount: number) => boolean;
}
