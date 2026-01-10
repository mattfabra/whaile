
import { Asset, StakingPosition, LendingPosition, BorrowingPosition } from "@/types/wallet";

// Estado inicial: saldo zerado - saldos reais vêm da blockchain quando conectado
export const initialBalance = 0;

export const initialAssets: Asset[] = [];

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
