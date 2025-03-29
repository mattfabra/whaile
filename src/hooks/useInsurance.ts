
import { useState, useEffect } from 'react';
import { useP2PInsurance } from '@/services/insurance/p2pInsuranceService';
import { 
  InsuranceContribution, 
  InsurancePolicy, 
  InsuranceClaim 
} from '@/services/crypto/types';

export const useInsurance = () => {
  const p2pInsurance = useP2PInsurance();
  
  const [contributions, setContributions] = useState<InsuranceContribution[]>([]);
  const [policies, setPolicies] = useState<InsurancePolicy[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  
  // Contribuir para um pool
  const contributeToPool = async (
    poolId: string, 
    amount: number, 
    tokenSymbol: string
  ) => {
    setLoading(true);
    try {
      const contribution = await p2pInsurance.contributeToPool(poolId, amount, tokenSymbol);
      if (contribution) {
        setContributions(prev => [...prev, contribution]);
        return contribution;
      }
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  // Retirar de um pool
  const withdrawFromPool = async (contributionId: string, amount: number) => {
    setLoading(true);
    try {
      const success = await p2pInsurance.withdrawFromPool(contributionId, amount);
      if (success) {
        // Remover ou atualizar a contribuição
        setContributions(prev => 
          prev.filter(c => c.id !== contributionId)
        );
      }
      return success;
    } finally {
      setLoading(false);
    }
  };
  
  // Criar uma apólice
  const createPolicy = async (
    poolId: string,
    coverageAmount: number,
    premium: number,
    duration: number,
    riskType: string
  ) => {
    setLoading(true);
    try {
      const policy = await p2pInsurance.createPolicy(
        poolId, 
        coverageAmount, 
        premium, 
        duration, 
        riskType
      );
      
      if (policy) {
        setPolicies(prev => [...prev, policy]);
        return policy;
      }
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  // Criar um sinistro
  const createClaim = async (
    policyId: string,
    amount: number,
    reason: string,
    evidence: string
  ) => {
    setLoading(true);
    try {
      const claim = await p2pInsurance.createClaim(
        policyId,
        amount,
        reason,
        evidence
      );
      
      if (claim) {
        setClaims(prev => [...prev, claim]);
        return claim;
      }
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  // Reclamar recompensas
  const claimRewards = async (contributionId: string) => {
    setLoading(true);
    try {
      const rewards = await p2pInsurance.claimRewards(contributionId);
      
      // Atualizar as recompensas na contribuição
      if (rewards > 0) {
        setContributions(prev => 
          prev.map(c => 
            c.id === contributionId 
              ? { ...c, rewards: c.rewards + rewards } 
              : c
          )
        );
      }
      
      return rewards;
    } finally {
      setLoading(false);
    }
  };
  
  return {
    contributions,
    policies,
    claims,
    loading,
    contributeToPool,
    withdrawFromPool,
    createPolicy,
    createClaim,
    claimRewards,
  };
};
