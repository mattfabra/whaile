
import { useState } from 'react';
import { usePoolOperations } from './usePoolOperations';
import { usePolicyOperations } from './usePolicyOperations';
import { UseInsurancePoolsHook } from './types';

export function useInsurancePools(): UseInsurancePoolsHook {
  const [loading, setLoading] = useState(false);
  
  const {
    pools,
    contributions,
    getPoolById,
    contributeToPool,
    withdrawFromPool,
    claimRewards
  } = usePoolOperations();
  
  const {
    policies,
    claims,
    createPolicy,
    createClaim
  } = usePolicyOperations();
  
  // Combine loading states from both hooks
  const isLoading = loading || 
    contributeToPool.loading || 
    withdrawFromPool.loading || 
    createPolicy.loading || 
    createClaim.loading || 
    claimRewards.loading;

  return {
    pools,
    getPoolById,
    contributions,
    policies,
    claims,
    loading: isLoading,
    contributeToPool,
    withdrawFromPool,
    createPolicy,
    createClaim,
    claimRewards
  };
}
