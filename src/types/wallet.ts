
export interface Asset {
  symbol: string;
  name: string;
  amount: number;
  value: number;
}

export interface StakingPosition {
  id: string;
  asset: string;
  amount: number;
  apy: number;
  startDate: string;
  endDate?: string;
  rewards: number;
}

export interface LendingPosition {
  id: string;
  asset: string;
  amount: number;
  apy: number;
  startDate: string;
  endDate?: string;
  interest: number;
}

export interface BorrowingPosition {
  id: string;
  asset: string;
  amount: number;
  apr: number;
  startDate: string;
  endDate?: string;
  interest: number;
  collateral: {
    asset: string;
    amount: number;
    value: number;
  };
}

// Import the Transaction type from the TransactionHistory component
import { Transaction } from "@/components/trading/TransactionHistory";

export interface WalletContextType {
  balance: number;
  assets: Asset[];
  stakingPositions: StakingPosition[];
  lendingPositions: LendingPosition[];
  borrowingPositions: BorrowingPosition[];
  transactions: Transaction[]; 
  addFunds: (amount: number) => void;
  buyAsset: (symbol: string, name: string, amount: number, price: number) => void;
  sellAsset: (symbol: string, amount: number, price: number) => void;
  createStakingPosition: (asset: string, amount: number, apy: number) => void;
  createLendingPosition: (asset: string, amount: number, apy: number) => Promise<boolean>;
  createBorrowingPosition: (asset: string, amount: number, apr: number, collateralAsset: string, collateralAmount: number) => Promise<boolean>;
  withdrawStaking: (id: string, amount: number) => void;
  withdrawLending: (id: string, amount: number) => Promise<boolean>;
  repayBorrowing: (id: string, amount: number) => Promise<boolean>;
  addAsset: (symbol: string, amount: number, value: number) => void;
  addAssetDirectly: (symbol: string, name: string, amount: number) => void; // Add this new function
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>;
  setBorrowingPositions: React.Dispatch<React.SetStateAction<BorrowingPosition[]>>;
}
