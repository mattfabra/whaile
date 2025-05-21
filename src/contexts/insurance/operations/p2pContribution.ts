
import { InsuranceContribution } from '@/services/insurance/types';
import { toast } from "@/components/ui/use-toast";

// Minimum contribution amount per token
const MIN_CONTRIBUTION = {
  USDC: 100,
  USDT: 100,
  DAI: 100,
  ETH: 0.05,
  BTC: 0.001
};

interface CreateP2PContributionParams {
  account: string;
  poolId: string;
  amount: number;
  token: string;
  balance: number;
  addFunds: (amount: number) => void;
  contributions: InsuranceContribution[];
  setContributions: (contributions: InsuranceContribution[]) => void;
}

export const createP2PContribution = async ({
  account,
  poolId,
  amount,
  token,
  balance,
  addFunds,
  contributions,
  setContributions
}: CreateP2PContributionParams): Promise<InsuranceContribution | null> => {
  // Check for minimum contribution amount
  if (MIN_CONTRIBUTION[token] && amount < MIN_CONTRIBUTION[token]) {
    toast({
      title: "Valor mínimo não atingido",
      description: `Para ${token}, é necessário contribuir no mínimo ${MIN_CONTRIBUTION[token]} ${token}`,
      variant: "destructive",
    });
    return null;
  }
  
  if (balance < amount) {
    toast({
      title: "Saldo insuficiente",
      description: `Você precisa de pelo menos $${amount.toFixed(2)} para contribuir.`,
      variant: "destructive",
    });
    return null;
  }
  
  try {
    // Calculate pool total value (excluding user's existing contributions to this pool)
    const poolTotalValue = calculatePoolTotalValue(poolId, contributions);
    
    // Calculate pool share - proportional to current pool size
    const poolShare = calculatePoolShare(amount, poolTotalValue);
    
    // Deduct the amount from user's wallet
    addFunds(-amount);
    
    // Calculate estimated APY (will be fixed for demo)
    const apy = 8.5;
    
    const newContribution: InsuranceContribution = {
      id: `contrib-${Date.now()}`,
      userId: account,
      poolId,
      amount,
      token,
      apy,
      startDate: new Date().toISOString(),
      rewards: 0,
      poolShare, // Proportional calculation
    };
    
    setContributions([...contributions, newContribution]);
    
    toast({
      title: "Contribuição realizada com sucesso",
      description: `Você contribuiu com $${amount.toFixed(2)} para o pool de seguros.`,
    });
    
    return newContribution;
  } catch (error) {
    console.error("Error creating P2P contribution:", error);
    toast({
      title: "Erro ao contribuir",
      description: "Ocorreu um erro ao processar sua contribuição.",
      variant: "destructive",
    });
    return null;
  }
};

// Calculate the total value of a specific insurance pool
const calculatePoolTotalValue = (poolId: string, contributions: InsuranceContribution[]): number => {
  const poolContributions = contributions.filter(c => c.poolId === poolId);
  const total = poolContributions.reduce((sum, contribution) => sum + contribution.amount, 0);
  
  // Add a base value to ensure the pool isn't empty (for demo/simulation purposes)
  const basePoolValue = 100000; // $100,000 base for new pools
  return basePoolValue + total;
};

// Calculate the pool share percentage based on contribution amount and total pool value
const calculatePoolShare = (contributionAmount: number, poolTotalValue: number): number => {
  return (contributionAmount / poolTotalValue) * 100;
};

interface WithdrawContributionParams {
  contributionId: string;
  amount: number;
  addFunds: (amount: number) => void;
  contributions: InsuranceContribution[];
  setContributions: (contributions: InsuranceContribution[]) => void;
}

export const withdrawContribution = async ({
  contributionId,
  amount,
  addFunds,
  contributions,
  setContributions
}: WithdrawContributionParams): Promise<boolean> => {
  try {
    const contributionIndex = contributions.findIndex(c => c.id === contributionId);
    
    if (contributionIndex === -1) {
      toast({
        title: "Contribuição não encontrada",
        description: "A contribuição que você está tentando retirar não foi encontrada.",
        variant: "destructive",
      });
      return false;
    }
    
    const contribution = contributions[contributionIndex];
    
    // Calculate accumulated rewards based on time and APY
    const rewards = calculateRewards(contribution);
    const totalToWithdraw = amount + rewards;
    
    if (amount > contribution.amount) {
      toast({
        title: "Valor inválido",
        description: "O valor que você está tentando retirar excede sua contribuição.",
        variant: "destructive",
      });
      return false;
    }
    
    // Update contribution or remove if withdrawing all
    if (amount === contribution.amount) {
      setContributions(contributions.filter(c => c.id !== contributionId));
    } else {
      const updatedContributions = [...contributions];
      
      // Recalculate pool share for partial withdrawal
      const poolTotalValue = calculatePoolTotalValue(contribution.poolId, contributions);
      const newAmount = contribution.amount - amount;
      const newPoolShare = (newAmount / poolTotalValue) * 100;
      
      updatedContributions[contributionIndex] = {
        ...contribution,
        amount: newAmount,
        poolShare: newPoolShare
      };
      setContributions(updatedContributions);
    }
    
    // Return funds to user (including rewards)
    addFunds(totalToWithdraw);
    
    toast({
      title: "Retirada realizada com sucesso",
      description: `Você retirou $${totalToWithdraw.toFixed(2)} do pool de seguros (incluindo $${rewards.toFixed(2)} de rendimentos).`,
    });
    
    return true;
  } catch (error) {
    console.error("Error withdrawing contribution:", error);
    toast({
      title: "Erro ao retirar contribuição",
      description: "Ocorreu um erro ao processar sua solicitação.",
      variant: "destructive",
    });
    return false;
  }
};

// Calculate accumulated rewards based on time and APY
const calculateRewards = (contribution: InsuranceContribution): number => {
  const startDate = new Date(contribution.startDate);
  const currentDate = new Date();
  
  // Calculate days elapsed
  const millisecondsElapsed = currentDate.getTime() - startDate.getTime();
  const daysElapsed = millisecondsElapsed / (1000 * 60 * 60 * 24);
  
  // Calculate rewards: principal * (APY/365) * days
  const dailyRate = contribution.apy / 100 / 365;
  const rewards = contribution.amount * dailyRate * daysElapsed;
  
  return rewards;
};
