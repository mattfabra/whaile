import { useState, useEffect } from 'react';
import { useP2PInsurance as useP2PService } from '@/services/insurance/p2pInsuranceService';
import { InsurancePool } from '@/services/insurance/types';

// Mock data for yield details and user pool share
const mockYieldDetails = {
  apy: 8.5,
  daily: 0.23,
  weekly: 1.63,
  monthly: 7.08,
  annual: 85.0,
  yield: 85.0,
  fee: 0.85,
  final: 84.15
};

export const useP2PInsurance = () => {
  const [pools, setPools] = useState<InsurancePool[]>([]);
  const [loading, setLoading] = useState(false);
  const [userPoolShare, setUserPoolShare] = useState(0);
  const [yieldDetails, setYieldDetails] = useState(mockYieldDetails);
  
  const p2pService = useP2PService();
  
  useEffect(() => {
    const fetchPools = async () => {
      setLoading(true);
      try {
        const poolsData = await p2pService.getPools();
        setPools(poolsData);
      } catch (error) {
        console.error('Error fetching pools:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchPools();
  }, []);
  
  // Mock user pool share - in real app, this would come from blockchain
  useEffect(() => {
    // Simulate user participation in pools
    setUserPoolShare(2.5); // 2.5% participation
  }, []);
  
  return {
    pools,
    loading,
    yieldDetails,
    userPoolShare,
    ...p2pService
  };
};