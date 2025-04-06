import { Asset, StakingPosition, LendingPosition, BorrowingPosition } from "@/types/wallet";

export const initialBalance = 10000; // Start with $10k balance

export const initialAssets: Asset[] = [
  { symbol: 'BTC', name: 'Bitcoin', amount: 0.05, value: 2100 },
  { symbol: 'ETH', name: 'Ethereum', amount: 1.2, value: 3360 },
  { symbol: 'SOL', name: 'Solana', amount: 15, value: 1470 },
  { symbol: 'USDT', name: 'Tether', amount: 10000, value: 10000 }, // Adding 10,000 USDT
];

export const initialStakingPositions: StakingPosition[] = [
  { 
    id: '1', 
    asset: 'ETH', 
    amount: 0.5, 
    apy: 4.2, 
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), 
    rewards: 0.002
  }
];

export const initialLendingPositions: LendingPosition[] = [
  { 
    id: '1', 
    asset: 'USDT', 
    amount: 1000, 
    apy: 8.5, 
    startDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(), 
    interest: 10.5
  }
];

export const initialBorrowingPositions: BorrowingPosition[] = [
  { 
    id: '1', 
    asset: 'USDT', 
    amount: 500, 
    apr: 12.5, 
    startDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), 
    interest: 2.5,
    collateral: {
      asset: 'ETH',
      amount: 0.2,
      value: 560
    }
  }
];

// Export a combined initial state that can be used by the context
export const initialState = {
  balance: initialBalance,
  assets: initialAssets,
  stakingPositions: initialStakingPositions,
  lendingPositions: initialLendingPositions,
  borrowingPositions: initialBorrowingPositions
};
