
import { InsuranceContribution, InsurancePolicy, InsuranceClaim } from '@/services/crypto/types';

export type InsurancePosition = {
  id: string;
  type: "blockchain" | "p2p" | "full";
  coverageAmount: number;
  premium: number;
  startDate: string;
  endDate: string;
  status: "active" | "expired" | "pending" | "paid";
  service?: string;
  apy?: number;
  yield?: number;
  nftId?: string;
};

export interface BlockchainInsuranceOperations {
  createBlockchainInsurance: (amount: number, coverageType: string) => Promise<InsurancePosition | null>;
}

export interface P2PInsuranceOperations {
  joinP2PInsurancePool: (amount: number, asset: string) => Promise<InsurancePosition | null>;
  withdrawFromP2PPool: (positionId: string) => Promise<boolean>;
}

export interface FullCoverageOperations {
  createFullCoveragePack: (amount: number) => Promise<InsurancePosition | null>;
}

export interface InsurancePositionOperations {
  renewInsurancePosition: (positionId: string) => Promise<boolean>;
}

export interface InsuranceTotals {
  totalLent: number;
  totalBorrowed: number;
}

export interface UseInsuranceHook {
  // Lending properties and methods
  lendingPositions: any[];
  createLendingPosition: (asset: string, amount: number, apy: number) => Promise<boolean>;
  withdrawLending: (id: string, amount: number) => Promise<boolean>;
  
  // Borrowing properties and methods
  borrowingPositions: any[];
  createBorrowingPosition: (asset: string, amount: number, apy: number, collateralAsset: string, collateralAmount: number) => Promise<boolean>;
  repayBorrowing: (id: string, amount: number) => Promise<boolean>;
  
  // Insurance properties and methods
  insurancePositions: InsurancePosition[];
  insurancePools: InsuranceContribution[];
  
  // Insurance operations
  createBlockchainInsurance: (amount: number, coverageType: string) => Promise<InsurancePosition | null>;
  joinP2PInsurancePool: (amount: number, asset: string) => Promise<InsurancePosition | null>;
  createFullCoveragePack: (amount: number) => Promise<InsurancePosition | null>;
  renewInsurancePosition: (positionId: string) => Promise<boolean>;
  withdrawFromP2PPool: (positionId: string) => Promise<boolean>;
  
  // Shared properties
  loading: boolean;
  totals: InsuranceTotals;
}
