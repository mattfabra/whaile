
import { useState } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { InsurancePool, InsuranceContribution, InsurancePolicy, InsuranceClaim } from '@/services/crypto/types';
import { useP2PInsurance } from '@/services/insurance/p2pInsuranceService';

export function useInsurance() {
  const [contributions, setContributions] = useState<InsuranceContribution[]>([]);
  const [policies, setPolicies] = useState<InsurancePolicy[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [loading, setLoading] = useState(false);
  const p2pInsurance = useP2PInsurance();
  const { toast } = useToast();

  const contributeToPool = async (poolId: string, amount: number, token: string) => {
    try {
      setLoading(true);
      const contribution = await p2pInsurance.contributeToPool(poolId, amount, token);
      setContributions(prev => [...prev, contribution]);
      toast({
        title: "Contribuição realizada",
        description: `Você contribuiu ${amount} ${token} para o pool de seguro`,
      });
      setLoading(false);
      return contribution;
    } catch (error) {
      toast({
        title: "Erro na contribuição",
        description: "Não foi possível processar sua contribuição",
        variant: "destructive",
      });
      setLoading(false);
      return null;
    }
  };

  const createClaim = async (policyId: string, amount: number, reason: string, evidence: string) => {
    try {
      setLoading(true);
      const claim = await p2pInsurance.createClaim(policyId, amount, reason, evidence);
      setClaims(prev => [...prev, claim]);
      toast({
        title: "Sinistro criado",
        description: "Seu sinistro foi enviado para análise",
      });
      setLoading(false);
      return claim;
    } catch (error) {
      toast({
        title: "Erro ao criar sinistro",
        description: "Não foi possível registrar seu sinistro",
        variant: "destructive",
      });
      setLoading(false);
      return null;
    }
  };

  const claimRewards = async (contributionId: string) => {
    try {
      setLoading(true);
      const rewards = await p2pInsurance.claimRewards(contributionId);
      
      // Update the contribution with zero rewards
      setContributions(prev => prev.map(contrib =>
        contrib.id === contributionId
          ? { ...contrib, rewards: 0 }
          : contrib
      ));
      
      toast({
        title: "Recompensas reclamadas",
        description: `Você recebeu ${rewards.toFixed(4)} tokens em recompensas`,
      });
      
      setLoading(false);
      return rewards;
    } catch (error) {
      toast({
        title: "Erro ao reclamar recompensas",
        description: "Não foi possível processar suas recompensas",
        variant: "destructive",
      });
      setLoading(false);
      return 0;
    }
  };

  return {
    contributions,
    policies,
    claims,
    loading,
    contributeToPool,
    createClaim,
    claimRewards,
  };
}
