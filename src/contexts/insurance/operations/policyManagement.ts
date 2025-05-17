
import { InsurancePolicy, InsuranceClaim } from '@/services/insurance/types';
import { toast } from "@/components/ui/use-toast";

interface CancelPolicyParams {
  policyId: string;
  policies: InsurancePolicy[];
  setPolicies: (policies: InsurancePolicy[]) => void;
  addFunds: (amount: number) => void;
}

export const cancelPolicy = async ({
  policyId,
  policies,
  setPolicies,
  addFunds
}: CancelPolicyParams): Promise<boolean> => {
  try {
    const policyIndex = policies.findIndex(p => p.id === policyId);
    
    if (policyIndex === -1) {
      toast({
        title: "Apólice não encontrada",
        description: "A apólice que você está tentando cancelar não foi encontrada.",
        variant: "destructive",
      });
      return false;
    }
    
    const policy = policies[policyIndex];
    const now = new Date();
    const startDate = new Date(policy.startDate);
    const daysSinceStart = (now.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000);
    
    // Policy can be cancelled before start or after 7 days
    if (now < startDate || daysSinceStart >= 7) {
      const endDate = new Date(policy.endDate);
      const remainingDays = (endDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000);
      const totalDays = (endDate.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000);
      
      // Calculate refund (proportional to remaining time)
      const refundPercentage = Math.max(remainingDays / totalDays, 0);
      const refundAmount = policy.premium * refundPercentage;
      
      // Update policy status
      const updatedPolicies = [...policies];
      updatedPolicies[policyIndex] = {
        ...policy,
        active: false
      };
      
      setPolicies(updatedPolicies);
      
      // Refund the user
      addFunds(refundAmount);
      
      toast({
        title: "Apólice cancelada",
        description: `Sua apólice foi cancelada com sucesso. Reembolso de $${refundAmount.toFixed(2)}.`,
      });
      
      return true;
    } else {
      toast({
        title: "Cancelamento não permitido",
        description: "Apólices só podem ser canceladas antes do início ou após 7 dias de ativação.",
        variant: "destructive",
      });
      return false;
    }
  } catch (error) {
    console.error("Error cancelling policy:", error);
    toast({
      title: "Erro ao cancelar apólice",
      description: "Ocorreu um erro ao processar sua solicitação.",
      variant: "destructive",
    });
    return false;
  }
};

interface CreateClaimParams {
  account: string;
  policyId: string;
  amount: number;
  reason: string;
  evidence: string;
  policies: InsurancePolicy[];
  claims: InsuranceClaim[];
  setClaims: (claims: InsuranceClaim[]) => void;
}

export const createClaim = async ({
  account,
  policyId,
  amount,
  reason,
  evidence,
  policies,
  claims,
  setClaims
}: CreateClaimParams): Promise<InsuranceClaim | null> => {
  try {
    const policy = policies.find(p => p.id === policyId);
    
    if (!policy) {
      toast({
        title: "Apólice não encontrada",
        description: "A apólice para a qual você está tentando criar um sinistro não foi encontrada.",
        variant: "destructive",
      });
      return null;
    }
    
    if (!policy.active) {
      toast({
        title: "Apólice inativa",
        description: "Não é possível criar sinistros para apólices inativas.",
        variant: "destructive",
      });
      return null;
    }
    
    if (amount > policy.coverageAmount) {
      toast({
        title: "Valor excede cobertura",
        description: `O valor solicitado excede o valor da cobertura ($${policy.coverageAmount.toFixed(2)}).`,
        variant: "destructive",
      });
      return null;
    }
    
    const now = new Date().toISOString();
    
    const newClaim: InsuranceClaim = {
      id: `claim-${Date.now()}`,
      policyId,
      userId: account,
      amount,
      reason,
      evidence,
      status: 'pending',
      votes: [],
      createdAt: now,
      updatedAt: now
    };
    
    setClaims([...claims, newClaim]);
    
    toast({
      title: "Sinistro criado com sucesso",
      description: "Seu sinistro foi enviado e será analisado em até 24 horas.",
    });
    
    return newClaim;
  } catch (error) {
    console.error("Error creating claim:", error);
    toast({
      title: "Erro ao criar sinistro",
      description: "Ocorreu um erro ao processar sua solicitação.",
      variant: "destructive",
    });
    return null;
  }
};
