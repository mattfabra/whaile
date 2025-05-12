
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { InsuranceContribution, InsurancePolicy, InsuranceClaim } from '@/services/crypto/types';
import { useWallet } from '@/contexts/WalletContext';

export type InsurancePool = {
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
};

// Mock pools data
const mockPools: InsurancePool[] = [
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

export function useInsurancePools() {
  const [pools, setPools] = useState<InsurancePool[]>([]);
  const [contributions, setContributions] = useState<InsuranceContribution[]>([]);
  const [policies, setPolicies] = useState<InsurancePolicy[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [loading, setLoading] = useState(false);
  
  const { toast } = useToast();
  const wallet = useWallet();

  // Carregar pools na inicialização
  useEffect(() => {
    setPools(mockPools);
  }, []);
  
  const getPoolById = (poolId: string) => {
    return pools.find(pool => pool.id === poolId) || null;
  };

  const contributeToPool = async (poolId: string, amount: number, token: string) => {
    try {
      setLoading(true);
      
      const pool = getPoolById(poolId);
      if (!pool) {
        throw new Error("Pool not found");
      }
      
      // Return a mock contribution
      const newContribution = {
        id: `contrib-${Date.now()}`,
        userId: wallet.assets[0]?.symbol || "user1",
        poolId,
        amount,
        token,
        apy: pool.averageAPY,
        startDate: new Date().toISOString(),
        rewards: 0,
        poolShare: (amount / pool.totalValue) * 100,
      };
      
      // Add to state
      setContributions(prev => [...prev, newContribution]);
      
      toast({ 
        title: "Contribuição realizada", 
        description: `Você contribuiu com ${amount} ${token} para o pool ${pool.name}`
      });
      
      return newContribution;
    } catch (error) {
      console.error("Error contributing to pool:", error);
      toast({ 
        title: "Erro", 
        description: "Não foi possível realizar a contribuição",
        variant: "destructive"
      });
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  const withdrawFromPool = async (contributionId: string, amount: number) => {
    try {
      setLoading(true);
      
      const contribution = contributions.find(c => c.id === contributionId);
      if (!contribution) {
        throw new Error("Contribution not found");
      }
      
      if (amount > contribution.amount) {
        throw new Error("Insufficient balance");
      }
      
      // Update or remove contribution
      if (amount === contribution.amount) {
        // Remove contribution if withdrawing all
        setContributions(prev => prev.filter(c => c.id !== contributionId));
      } else {
        // Update contribution amount if partial withdrawal
        setContributions(prev => prev.map(c => {
          if (c.id === contributionId) {
            return {...c, amount: c.amount - amount};
          }
          return c;
        }));
      }
      
      toast({ 
        title: "Resgate realizado", 
        description: `Você resgatou ${amount} ${contribution.token} do pool`
      });
      
      return true;
    } catch (error) {
      console.error("Error withdrawing from pool:", error);
      toast({ 
        title: "Erro", 
        description: "Não foi possível realizar o resgate",
        variant: "destructive"
      });
      return false;
    } finally {
      setLoading(false);
    }
  };
  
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
  
  const claimRewards = async (contributionId: string) => {
    try {
      setLoading(true);
      
      const contribution = contributions.find(c => c.id === contributionId);
      if (!contribution) {
        throw new Error("Contribution not found");
      }
      
      // Calculate rewards based on APY
      const startDate = new Date(contribution.startDate);
      const now = new Date();
      const daysActive = (now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
      const yearFraction = daysActive / 365;
      const rewards = contribution.amount * (contribution.apy / 100) * yearFraction;
      
      // Reset rewards in the contribution
      setContributions(prev => prev.map(c => {
        if (c.id === contributionId) {
          return {...c, rewards: 0};
        }
        return c;
      }));
      
      toast({ 
        title: "Recompensas resgatadas", 
        description: `Você recebeu ${rewards.toFixed(2)} ${contribution.token} em recompensas`
      });
      
      return parseFloat(rewards.toFixed(2));
    } catch (error) {
      console.error("Error claiming rewards:", error);
      toast({ 
        title: "Erro", 
        description: "Não foi possível resgatar as recompensas",
        variant: "destructive"
      });
      return 0;
    } finally {
      setLoading(false);
    }
  };

  return {
    pools,
    getPoolById,
    contributions,
    policies,
    claims,
    loading,
    contributeToPool,
    withdrawFromPool,
    createPolicy,
    createClaim,
    claimRewards
  };
}
