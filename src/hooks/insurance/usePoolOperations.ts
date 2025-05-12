
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { InsurancePool } from './types';
import { InsuranceContribution } from '@/services/crypto/types';
import { useWallet } from '@/contexts/WalletContext';
import { mockPools } from './mockData';

export function usePoolOperations() {
  const [pools, setPools] = useState<InsurancePool[]>(mockPools);
  const [contributions, setContributions] = useState<InsuranceContribution[]>([]);
  const [loading, setLoading] = useState(false);
  
  const { toast } = useToast();
  const wallet = useWallet();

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
    contributions,
    loading,
    getPoolById,
    contributeToPool,
    withdrawFromPool,
    claimRewards
  };
}
