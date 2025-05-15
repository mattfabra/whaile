
import { useState, useEffect } from 'react';
import { InsurancePool } from '@/services/insurance/types';

// Sample insurance pools data
const INSURANCE_POOLS: InsurancePool[] = [
  {
    id: 'pool-1',
    name: 'DeFi Coverage Pool',
    totalValue: 1250000,
    activeContributors: 125,
    claimsPaid: 17,
    averageAPY: 8.5,
    riskScore: 3,
    coverageRatio: 275,
    tokenAddress: '0x123...456',
    createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(), // 60 days ago
  },
  {
    id: 'pool-2',
    name: 'Exchange Insolvency Protection',
    totalValue: 2500000,
    activeContributors: 310,
    claimsPaid: 5,
    averageAPY: 6.2,
    riskScore: 2,
    coverageRatio: 450,
    tokenAddress: '0x789...012',
    createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(), // 120 days ago
  },
  {
    id: 'pool-3',
    name: 'Private Key Loss Coverage',
    totalValue: 750000,
    activeContributors: 48,
    claimsPaid: 12,
    averageAPY: 12.7,
    riskScore: 7,
    coverageRatio: 150,
    tokenAddress: '0x345...678',
    createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(), // 45 days ago
  }
];

export const useInsurancePools = () => {
  const [pools, setPools] = useState<InsurancePool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    fetchPools();
  }, []);
  
  const fetchPools = async () => {
    try {
      setLoading(true);
      // In a real application, this would be an API call to fetch pools
      // For demo purposes, we'll use the mock data
      setPools(INSURANCE_POOLS);
      setError(null);
    } catch (err) {
      console.error("Error fetching insurance pools:", err);
      setError("Failed to load insurance pools");
    } finally {
      setLoading(false);
    }
  };
  
  const getPoolById = (poolId: string): InsurancePool | undefined => {
    return pools.find(pool => pool.id === poolId);
  };
  
  return {
    pools,
    loading,
    error,
    fetchPools,
    getPoolById,
  };
};
