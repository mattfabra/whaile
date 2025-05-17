
import { InsuranceContribution } from '@/services/insurance/types';
import { toast } from "@/components/ui/use-toast";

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
  if (balance < amount) {
    toast({
      title: "Saldo insuficiente",
      description: `Você precisa de pelo menos $${amount.toFixed(2)} para contribuir.`,
      variant: "destructive",
    });
    return null;
  }
  
  try {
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
      poolShare: (amount / 100000) * 100, // Simplified calculation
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
      updatedContributions[contributionIndex] = {
        ...contribution,
        amount: contribution.amount - amount,
        poolShare: ((contribution.amount - amount) / 100000) * 100 // Simplified calculation
      };
      setContributions(updatedContributions);
    }
    
    // Return funds to user
    addFunds(amount);
    
    toast({
      title: "Retirada realizada com sucesso",
      description: `Você retirou $${amount.toFixed(2)} do pool de seguros.`,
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
