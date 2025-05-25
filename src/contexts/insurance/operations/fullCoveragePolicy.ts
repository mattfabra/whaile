
import { InsurancePolicy } from '@/services/insurance/types';
import { toast } from "@/hooks/use-toast";

interface CreateFullCoveragePolicyParams {
  account: string;
  coverageAmount: number;
  balance: number;
  addFunds: (amount: number) => void;
  policies: InsurancePolicy[];
  setPolicies: (policies: InsurancePolicy[]) => void;
}

export const createFullCoveragePolicy = async ({
  account,
  coverageAmount,
  balance,
  addFunds,
  policies,
  setPolicies
}: CreateFullCoveragePolicyParams): Promise<InsurancePolicy | null> => {
  // Calculate premium (5% blockchain + 3% P2P - 10% discount)
  const blockchainPremium = coverageAmount * 0.05;
  const p2pPremium = coverageAmount * 0.03;
  const subtotal = blockchainPremium + p2pPremium;
  const discount = subtotal * 0.1;
  const totalPremium = subtotal - discount;
  
  console.log(`Full Coverage: Coverage ${coverageAmount}, Premium ${totalPremium}, Current Balance ${balance}`);
  
  if (balance < totalPremium) {
    toast({
      title: "Saldo insuficiente",
      description: `Você precisa de pelo menos $${totalPremium.toFixed(2)} para comprar esta apólice. Saldo atual: $${balance.toFixed(2)}`,
      variant: "destructive",
    });
    return null;
  }
  
  try {
    // Deduct the premium from user's wallet (will use USDT first, then balance)
    console.log(`Deducting ${totalPremium} from wallet for full coverage policy`);
    addFunds(-totalPremium);
    
    // Create the policy
    const now = new Date();
    const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days
    
    const newPolicy: InsurancePolicy = {
      id: `policy-${Date.now()}`,
      userId: account,
      type: 'fullCoverage',
      coverageAmount,
      premium: totalPremium,
      startDate: now.toISOString(),
      endDate: endDate.toISOString(),
      active: true,
      coverageAssets: ['USD', 'ETH', 'BTC'],
      riskType: 'other', // Full coverage covers multiple risk types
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
      title: "Full Coverage Pack ativado",
      description: `Seu pacote de cobertura total de $${coverageAmount.toFixed(2)} foi ativado.`,
    });
    
    console.log(`Full coverage policy created successfully:`, newPolicy);
    
    return newPolicy;
  } catch (error) {
    console.error("Error creating full coverage policy:", error);
    toast({
      title: "Erro ao criar pacote",
      description: "Ocorreu um erro ao processar sua solicitação.",
      variant: "destructive",
    });
    return null;
  }
};
