
import { Asset, StakingPosition, LendingPosition, BorrowingPosition } from "@/types/wallet";

// Novo estado inicial: apenas 10.000 USDT, todas as outras zeradas
export const initialBalance = 10000;

export const initialAssets: Asset[] = [
  { symbol: 'USDT', name: 'Tether', amount: 10000, value: 10000 }
];

// Nenhuma posição inicial
export const initialStakingPositions: StakingPosition[] = [];
export const initialLendingPositions: LendingPosition[] = [];
export const initialBorrowingPositions: BorrowingPosition[] = [];

// Exporta o estado combinado
export const initialState = {
  balance: initialBalance,
  assets: initialAssets,
  stakingPositions: initialStakingPositions,
  lendingPositions: initialLendingPositions,
  borrowingPositions: initialBorrowingPositions
};
