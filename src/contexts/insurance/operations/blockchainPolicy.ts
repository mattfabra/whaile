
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
  token: string;
  tokenPrice: number;
  deductFromAsset: (symbol: string, amount: number) => boolean;
}

export const createBlockchainPolicy = async ({
  account,
  coverageAmount,
  riskType,
  duration,
  balance,
  addFunds,
  policies,
  setPolicies,
  token,
  tokenPrice,
  deductFromAsset
}: CreateBlockchainPolicyParams): Promise<InsurancePolicy | null> => {
  // Calculate premium in USD (5% + 0.5% oracle fee + 0.25% network fee)
  const basePremium = coverageAmount * 0.05;
  const oracleFee = coverageAmount * 0.005;
  const networkFee = coverageAmount * 0.0025;
  const totalPremiumUSD = basePremium + oracleFee + networkFee;
  
  // Calculate premium in crypto
  if (tokenPrice <= 0) {
    toast({
      title: "Erro ao processar",
      description: "Não foi possível obter o preço do token. Tente novamente.",
      variant: "destructive",
    });
    return null;
  }
  
  const premiumInCrypto = totalPremiumUSD / tokenPrice;
  
  console.log(`Blockchain Insurance: Coverage $${coverageAmount}, Premium $${totalPremiumUSD} (${premiumInCrypto.toFixed(6)} ${token.toUpperCase()})`);
  
  try {
    // Deduct the premium from the specific crypto asset
    console.log(`Attempting to deduct ${premiumInCrypto} ${token.toUpperCase()} for insurance premium`);
    const success = deductFromAsset(token, premiumInCrypto);
    
    if (!success) {
      toast({
        title: "Saldo insuficiente",
        description: `Você precisa de pelo menos ${premiumInCrypto.toFixed(6)} ${token.toUpperCase()} para pagar o prêmio do seguro.`,
        variant: "destructive",
      });
      return null;
    }
    
    // Create the policy
    const now = new Date();
    const endDate = new Date(now.getTime() + duration * 1000);
    
    const newPolicy: InsurancePolicy = {
      id: `policy-${Date.now()}`,
      userId: account,
      type: 'blockchain',
      coverageAmount,
      premium: totalPremiumUSD,
      startDate: now.toISOString(),
      endDate: endDate.toISOString(),
      active: true,
      coverageAssets: [token.toUpperCase()],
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
      description: `Sua apólice de $${coverageAmount.toFixed(2)} foi criada. Prêmio pago: ${premiumInCrypto.toFixed(6)} ${token.toUpperCase()}`,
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
