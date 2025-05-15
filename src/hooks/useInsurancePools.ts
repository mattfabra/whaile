
// Temporary placeholder for useInsurancePools hook

export interface InsurancePool {
  id: string;
  name: string;
  asset: string;
  tvl: number;
  apy: number;
  coverageRatio: number;
  tokenAddress: string;
  createdAt: string;
}

export function useInsurancePools() {
  const pools: InsurancePool[] = [];
  
  return {
    pools,
    loading: false,
    error: null
  };
}
