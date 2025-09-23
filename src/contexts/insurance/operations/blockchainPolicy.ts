
import { InsurancePolicy, RiskType } from '@/services/insurance/types';
import { toast } from "@/hooks/use-toast";
import { collateralManagementService } from '@/contexts/wallet/hooks/borrowing/collateralManagementService';

interface CreateBlockchainPolicyParams {
  account: string;
  coverageAmount: number;
  riskType: RiskType;
  duration: number;
  balance: number;
  addFunds: (amount: number) => void;
  policies: InsurancePolicy[];
  setPolicies: (policies: InsurancePolicy[]) => void;
}

export const createBlockchainPolicy = async ({
  account,
  coverageAmount,
  riskType,
  duration,
  balance,
  addFunds,
  policies,
  setPolicies
}: CreateBlockchainPolicyParams): Promise<InsurancePolicy | null> => {
  // Calculate premium (5% + 0.5% oracle fee + 0.25% network fee)
  const basePremium = coverageAmount * 0.05;
  const oracleFee = coverageAmount * 0.005;
  const networkFee = coverageAmount * 0.0025;
  const totalPremium = basePremium + oracleFee + networkFee;
  
  // Check available balance (not locked in staking, lending, or borrowing)
  const availableBalance = collateralManagementService.getAvailableBalance('USD', balance);
  
  console.log(`Blockchain Insurance: Coverage ${coverageAmount}, Premium ${totalPremium}, Total Balance ${balance}, Available Balance ${availableBalance}`);
  
  if (availableBalance < totalPremium) {
    const lockedAmount = balance - availableBalance;
    toast({
      title: "Saldo disponível insuficiente",
      description: lockedAmount > 0 
        ? `Você tem $${balance.toFixed(2)} no total, mas $${lockedAmount.toFixed(2)} estão bloqueados em outras operações. Saldo disponível: $${availableBalance.toFixed(2)}. Necessário: $${totalPremium.toFixed(2)}`
        : `Você precisa de pelo menos $${totalPremium.toFixed(2)} em saldo disponível para comprar esta apólice. Saldo disponível: $${availableBalance.toFixed(2)}`,
      variant: "destructive",
    });
    return null;
  }
  
  try {
    // Deduct the premium from user's wallet (will use USDT first, then balance)
    console.log(`Deducting ${totalPremium} from wallet for blockchain policy`);
    addFunds(-totalPremium);
    
    // Create the policy
    const now = new Date();
    const endDate = new Date(now.getTime() + duration * 1000);
    
    const newPolicy: InsurancePolicy = {
      id: `policy-${Date.now()}`,
      userId: account,
      type: 'blockchain',
      coverageAmount,
      premium: totalPremium,
      startDate: now.toISOString(),
      endDate: endDate.toISOString(),
      active: true,
      coverageAssets: ['USD'],
      riskType,
      nftId: `nft-${Date.now()}`
    };
    
    setPolicies([...policies, newPolicy]);
    
    // Dispatch insurance update event for portfolio refresh
    const insuranceEvent = new CustomEvent('insurance-updated', {
      detail: { 
        type: 'policy-created', 
        policyId: newPolicy.id,
        coverageAmount: newPolicy.coverageAmount,
        timestamp: Date.now() 
      }
    });
    window.dispatchEvent(insuranceEvent);
    
    toast({
      title: "Apólice criada com sucesso",
      description: `Sua apólice de $${coverageAmount.toFixed(2)} foi criada e um NFT foi gerado.`,
    });
    
    console.log(`Blockchain policy created successfully:`, newPolicy);
    
    return newPolicy;
  } catch (error) {
    console.error("Error creating blockchain policy:", error);
    toast({
      title: "Erro ao criar apólice",
      description: "Ocorreu um erro ao processar sua solicitação.",
      variant: "destructive",
    });
    return null;
  }
};
