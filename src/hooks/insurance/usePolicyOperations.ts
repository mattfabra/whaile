
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { InsurancePolicy, InsuranceClaim } from '@/services/crypto/types';
import { useWallet } from '@/contexts/WalletContext';

export function usePolicyOperations() {
  const [policies, setPolicies] = useState<InsurancePolicy[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [loading, setLoading] = useState(false);
  
  const { toast } = useToast();
  const wallet = useWallet();

  const createPolicy = async (
    poolId: string,
    coverageAmount: number,
    premium: number,
    duration: number,
    riskType: string
  ) => {
    try {
      setLoading(true);
      
      // Calculate end date
      const startDate = new Date();
      const endDate = new Date(startDate.getTime() + duration * 24 * 60 * 60 * 1000);
      
      const newPolicy: InsurancePolicy = {
        id: `policy-${Date.now()}`,
        userId: wallet.assets[0]?.symbol || "user1",
        poolId,
        coverageAmount,
        premium,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        active: true,
        coverageAssets: ['ETH', 'BTC'],
        riskType: riskType as any,
      };
      
      // Add to state
      setPolicies(prev => [...prev, newPolicy]);
      
      toast({ 
        title: "Apólice criada", 
        description: `Sua apólice foi criada com cobertura de ${coverageAmount} para ${riskType}`
      });
      
      return newPolicy;
    } catch (error) {
      console.error("Error creating policy:", error);
      toast({ 
        title: "Erro", 
        description: "Não foi possível criar a apólice",
        variant: "destructive"
      });
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  const createClaim = async (policyId: string, amount: number, reason: string, evidence: string) => {
    try {
      setLoading(true);
      
      const policy = policies.find(p => p.id === policyId);
      if (!policy) {
        throw new Error("Policy not found");
      }
      
      const newClaim: InsuranceClaim = {
        id: `claim-${Date.now()}`,
        policyId,
        userId: wallet.assets[0]?.symbol || "user1",
        amount,
        reason,
        evidence,
        status: 'pending',
        votes: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      // Add to state
      setClaims(prev => [...prev, newClaim]);
      
      toast({ 
        title: "Sinistro registrado", 
        description: `Seu sinistro foi registrado e está em análise`
      });
      
      return newClaim;
    } catch (error) {
      console.error("Error creating claim:", error);
      toast({ 
        title: "Erro", 
        description: "Não foi possível registrar o sinistro",
        variant: "destructive"
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    policies,
    claims,
    loading,
    createPolicy,
    createClaim
  };
}
