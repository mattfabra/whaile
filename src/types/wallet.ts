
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

export interface WalletContextType {
  balance: number;
  assets: Asset[];
  stakingPositions: StakingPosition[];
  lendingPositions: LendingPosition[];
  borrowingPositions: BorrowingPosition[];
  addFunds: (amount: number) => void;
  buyAsset: (symbol: string, name: string, amount: number, price: number) => void;
  sellAsset: (symbol: string, amount: number, price: number) => void;
  createStakingPosition: (asset: string, amount: number, apy: number) => void;
  createLendingPosition: (asset: string, amount: number, apy: number) => void;
  createBorrowingPosition: (asset: string, amount: number, apr: number, collateralAsset: string, collateralAmount: number) => void;
  withdrawStaking: (id: string, amount: number) => void;
  withdrawLending: (id: string, amount: number) => void;
  repayBorrowing: (id: string, amount: number) => void;
  addAsset: (symbol: string, amount: number, value: number) => void;
}
