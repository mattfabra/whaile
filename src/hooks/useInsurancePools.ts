
import { useState } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { InsuranceContribution, InsurancePolicy, InsuranceClaim } from '@/services/crypto/types';
import { useWallet } from '@/contexts/WalletContext';

export function useInsurancePools() {
  const [contributions, setContributions] = useState<InsuranceContribution[]>([]);
  const [policies, setPolicies] = useState<InsurancePolicy[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [loading, setLoading] = useState(false);
  
  const { toast } = useToast();
  const wallet = useWallet();

  const contributeToPool = async (poolId: string, amount: number, token: string) => {
    try {
      setLoading(true);
      toast({ title: "Contribuição simulada", description: "Esta é uma operação simulada" });
      
      // Return a mock object
      const newContribution = {
        id: `contrib-${Date.now()}`,
        userId: wallet.assets[0]?.symbol || "user1",
        poolId,
        amount,
        token,
        apy: 5.5,
        startDate: new Date().toISOString(),
        rewards: 0,
        poolShare: 0.5,
      };
      
      // Add to state
      setContributions(prev => [...prev, newContribution]);
      
      return newContribution;
    } catch (error) {
      console.error("Error contributing to pool:", error);
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  const createClaim = async (policyId: string, amount: number, reason: string, evidence: string) => {
    try {
      setLoading(true);
      toast({ title: "Sinistro criado", description: "Esta é uma operação simulada" });
      
      // Return a mock object - now with the correct status type
      const newClaim: InsuranceClaim = {
        id: `claim-${Date.now()}`,
        policyId,
        userId: "user1",
        amount,
        reason,
        evidence,
        status: 'pending', // Using a valid value from the union type
        votes: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      // Add to state
      setClaims(prev => [...prev, newClaim]);
      
      return newClaim;
    } catch (error) {
      console.error("Error creating claim:", error);
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  const claimRewards = async (contributionId: string) => {
    try {
      setLoading(true);
      toast({ title: "Recompensa reclamada", description: "Esta é uma operação simulada" });
      
      // Update the contribution to reflect claimed rewards
      setContributions(prev => prev.map(contrib => {
        if (contrib.id === contributionId) {
          return { ...contrib, rewards: 0 };
        }
        return contrib;
      }));
      
      return 0.5; // Mock reward amount
    } catch (error) {
      console.error("Error claiming rewards:", error);
      return 0;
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
    createClaim,
    claimRewards
  };
}
