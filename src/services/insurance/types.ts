
// Insurance types

export interface InsurancePolicy {
  id: string;
  userId: string;
  type: InsuranceType;
  coverageAmount: number;
  premium: number;
  startDate: string;
  endDate: string;
  active: boolean;
  coverageAssets: string[];
  riskType: RiskType;
  nftId?: string;
}

export interface InsuranceClaim {
  id: string;
  policyId: string;
  userId: string;
  amount: number;
  reason: string;
  evidence: string;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  votes: ClaimVote[];
  createdAt: string;
  updatedAt: string;
}

export interface ClaimVote {
  userId: string;
  vote: boolean;
  timestamp: string;
}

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

export interface InsuranceContribution {
  id: string;
  userId: string;
  poolId: string;
  amount: number;
  token: string;
  apy: number;
  startDate: string;
  rewards: number;
  poolShare: number;
}

export type InsuranceType = 'blockchain' | 'p2p' | 'fullCoverage';

export type RiskType = 
  | 'smartContract' 
  | 'flightDelay' 
  | 'eventCancellation' 
  | 'exchangeInsolvency' 
  | 'privateKeyLoss' 
  | 'oracleFailure'
  | 'other';

export const riskTypeNames: Record<RiskType, string> = {
  smartContract: 'Falhas de Smart Contract',
  flightDelay: 'Atrasos de Voo',
  eventCancellation: 'Cancelamento de Evento',
  exchangeInsolvency: 'Insolvência de Exchanges',
  privateKeyLoss: 'Perda de Chaves Privadas',
  oracleFailure: 'Falha de Oracle',
  other: 'Múltiplos Riscos'
};
