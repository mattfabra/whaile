
import { InsuranceContribution, InsurancePolicy, InsuranceClaim } from '@/services/crypto/types';

export interface InsurancePool {
  id: string;
  name: string;
  totalValue: number;
  activeContributors: number;
  claimsPaid: number;
  averageAPY: number;
  riskScore: number;
  coverageRatio: number;
  tokenAddress: string;
  createdAt: string;
}

export interface UseInsurancePoolsHook {
  pools: InsurancePool[];
  contributions: InsuranceContribution[];
  policies: InsurancePolicy[];
  claims: InsuranceClaim[];
  loading: boolean;
  getPoolById: (poolId: string) => InsurancePool | null;
  contributeToPool: (poolId: string, amount: number, token: string) => Promise<InsuranceContribution | null>;
  withdrawFromPool: (contributionId: string, amount: number) => Promise<boolean>;
  createPolicy: (poolId: string, coverageAmount: number, premium: number, duration: number, riskType: string) => Promise<InsurancePolicy | null>;
  createClaim: (policyId: string, amount: number, reason: string, evidence: string) => Promise<InsuranceClaim | null>;
  claimRewards: (contributionId: string) => Promise<number>;
}
