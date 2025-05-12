
import { useState } from 'react';
import { usePoolOperations } from './usePoolOperations';
import { usePolicyOperations } from './usePolicyOperations';
import { UseInsurancePoolsHook } from './types';

export function useInsurancePools(): UseInsurancePoolsHook {
  const [loading, setLoading] = useState(false);
  
  const poolOperations = usePoolOperations();
  const policyOperations = usePolicyOperations();
  
  // Combine loading states from both hooks
  const isLoading = loading || 
    poolOperations.loading || 
    policyOperations.loading;

  return {
    pools: poolOperations.pools,
    getPoolById: poolOperations.getPoolById,
    contributions: poolOperations.contributions,
    policies: policyOperations.policies,
    claims: policyOperations.claims,
    loading: isLoading,
    contributeToPool: poolOperations.contributeToPool,
    withdrawFromPool: poolOperations.withdrawFromPool,
    createPolicy: policyOperations.createPolicy,
    createClaim: policyOperations.createClaim,
    claimRewards: poolOperations.claimRewards
  };
}
