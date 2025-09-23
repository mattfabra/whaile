

import { InsuranceContribution } from '@/services/insurance/types';
import { toast } from "@/hooks/use-toast";
import { collateralManagementService } from '@/contexts/wallet/hooks/borrowing/collateralManagementService';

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

interface WithdrawContributionParams {
  contributionId: string;
  amount: number;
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
  // Check available balance (not locked in staking, lending, or borrowing)
  const availableBalance = collateralManagementService.getAvailableBalance('USD', balance);
  
  console.log(`P2P Contribution: Amount ${amount} ${token}, Total Balance ${balance}, Available Balance ${availableBalance}`);
  
  if (availableBalance < amount) {
    const lockedAmount = balance - availableBalance;
    toast({
      title: "Saldo disponível insuficiente",
      description: lockedAmount > 0 
        ? `Você tem $${balance.toFixed(2)} no total, mas $${lockedAmount.toFixed(2)} estão bloqueados em outras operações. Saldo disponível: $${availableBalance.toFixed(2)}. Necessário: $${amount.toFixed(2)}`
        : `Você precisa de pelo menos $${amount.toFixed(2)} em saldo disponível para contribuir para este pool. Saldo disponível: $${availableBalance.toFixed(2)}`,
      variant: "destructive",
    });
    return null;
  }
  
  try {
    // Deduct the contribution amount from user's wallet (will use USDT first, then balance)
    console.log(`Deducting ${amount} from wallet for P2P contribution`);
    addFunds(-amount);
    
    const newContribution: InsuranceContribution = {
      id: `contribution-${Date.now()}`,
      userId: account,
      poolId,
      amount,
      token,
      apy: 8.5, // Default APY
      startDate: new Date().toISOString(),
      rewards: 0,
      poolShare: 0.05 // Will be calculated properly later
    };
    
    setContributions([...contributions, newContribution]);
    
    toast({
      title: "Contribuição realizada",
      description: `Você contribuiu com ${amount} ${token} para o pool P2P.`,
    });
    
    console.log(`P2P contribution created successfully:`, newContribution);
    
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

export const withdrawContribution = async ({
  contributionId,
  amount,
  addFunds,
  contributions,
  setContributions
}: WithdrawContributionParams): Promise<boolean> => {
  try {
    const contribution = contributions.find(c => c.id === contributionId);
    
    if (!contribution) {
      toast({
        title: "Contribuição não encontrada",
        description: "Não foi possível encontrar sua contribuição.",
        variant: "destructive",
      });
      return false;
    }
    
    if (amount > contribution.amount) {
      toast({
        title: "Valor inválido",
        description: "Você não pode retirar mais do que contribuiu.",
        variant: "destructive",
      });
      return false;
    }
    
    // Add funds back to user's wallet
    addFunds(amount);
    
    // Update or remove the contribution
    if (amount === contribution.amount) {
      // Full withdrawal - remove contribution
      setContributions(contributions.filter(c => c.id !== contributionId));
      
      toast({
        title: "Retirada realizada",
        description: `Você retirou completamente sua contribuição de ${amount} ${contribution.token}.`,
      });
    } else {
      // Partial withdrawal - update contribution
      const updatedContributions = contributions.map(c => 
        c.id === contributionId 
          ? { ...c, amount: c.amount - amount }
          : c
      );
      setContributions(updatedContributions);
      
      toast({
        title: "Retirada parcial realizada",
        description: `Você retirou ${amount} ${contribution.token} do pool.`,
      });
    }
    
    return true;
  } catch (error) {
    console.error("Error withdrawing contribution:", error);
    toast({
      title: "Erro ao retirar",
      description: "Ocorreu um erro ao processar sua retirada.",
      variant: "destructive",
    });
    return false;
  }
};

