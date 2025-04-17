
import { Asset } from "@/types/wallet";
import { Transaction } from "@/components/trading/TransactionHistory";

export interface AssetOperationsReturn {
  assets: Asset[];
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>;
  balance: number;
  setBalance: React.Dispatch<React.SetStateAction<number>>;
  transactions: Transaction[];
  addFunds: (amount: number) => void;
  buyAsset: (symbol: string, name: string, amount: number, price: number) => void;
  sellAsset: (symbol: string, amount: number, price: number) => void;
  addAssetDirectly: (symbol: string, name: string, amount: number) => void;
}
