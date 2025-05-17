
import { 
  InsurancePolicy, 
  InsuranceClaim, 
  InsuranceContribution, 
  InsuranceType,
  RiskType
} from '@/services/insurance/types';

export interface InsuranceContextType {
  policies: InsurancePolicy[];
  claims: InsuranceClaim[];
  contributions: InsuranceContribution[];
  loadingPolicies: boolean;
  loadingClaims: boolean;
  loadingContributions: boolean;
  createBlockchainPolicy: (
    coverageAmount: number,
    riskType: RiskType,
    duration: number
  ) => Promise<InsurancePolicy | null>;
  createP2PContribution: (
    poolId: string,
    amount: number,
    token: string
  ) => Promise<InsuranceContribution | null>;
  createFullCoveragePolicy: (
    coverageAmount: number
  ) => Promise<InsurancePolicy | null>;
  cancelPolicy: (policyId: string) => Promise<boolean>;
  withdrawContribution: (contributionId: string, amount: number) => Promise<boolean>;
  createClaim: (
    policyId: string,
    amount: number,
    reason: string,
    evidence: string
  ) => Promise<InsuranceClaim | null>;
}
