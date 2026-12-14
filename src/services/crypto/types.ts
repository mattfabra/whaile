
export interface CryptoPrice {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  /** Optional; from CoinGecko markets when requested. */
  change7d?: number | null;
  change30d?: number | null;
  volume24h: number;
  marketCap: number;
  lastUpdated: string;
  image?: string;
  mint?: string;
}

export interface MarketNews {
  title: string;
  source: string;
  date: string;
  sentiment: string;
}

export interface RecommendationStyle {
  style: string;
  recommendations: string[];
}

// Interfaces para o sistema de seguro P2P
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

export interface InsuranceClaim {
  id: string;
  policyId: string;
  userId: string;
  amount: number;
  reason: string;
  evidence: string;
  status: 'pending' | 'voting' | 'approved' | 'rejected' | 'paid';
  votes: {
    validator: string;
    vote: boolean;
    timestamp: string;
  }[];
  createdAt: string;
  updatedAt: string;
  paymentTxHash?: string;
}

export interface InsurancePolicy {
  id: string;
  userId: string;
  poolId: string;
  coverageAmount: number;
  premium: number;
  startDate: string;
  endDate: string;
  active: boolean;
  coverageAssets: string[];
  riskType: 'exchange' | 'smart_contract' | 'private_key' | 'trading';
}

export interface InsuranceContribution {
  id: string;
  userId: string;
  poolId: string;
  amount: number;
  token: string;
  apy: number;
  startDate: string;
  withdrawalDate?: string;
  rewards: number;
  poolShare: number;
}
