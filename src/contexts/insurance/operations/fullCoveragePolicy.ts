
import { InsurancePolicy } from '@/services/insurance/types';
import { toast } from "@/components/ui/use-toast";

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
  
  if (balance < totalPremium) {
    toast({
      title: "Saldo insuficiente",
      description: `Você precisa de pelo menos $${totalPremium.toFixed(2)} para comprar esta apólice.`,
      variant: "destructive",
    });
    return null;
  }
  
  try {
    // Deduct the premium from user's wallet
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
    
    toast({
      title: "Full Coverage Pack ativado",
      description: `Seu pacote de cobertura total de $${coverageAmount.toFixed(2)} foi ativado.`,
    });
    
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
