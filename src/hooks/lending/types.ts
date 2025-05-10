
import { LendingPosition } from "@/types/wallet";

export interface LendingStateProps {
  lendingPositions: LendingPosition[];
  setLendingPositions: React.Dispatch<React.SetStateAction<LendingPosition[]>>;
  loading: boolean;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

export interface LendingOperationsProps {
  createLendingPosition: (asset: string, amount: number, apy: number) => Promise<boolean>;
  withdrawLending: (id: string, amount: number) => Promise<boolean>;
}
