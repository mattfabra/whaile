
import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "@/components/ui/use-toast";
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { useWallet } from '@/contexts/WalletContext';
import { 
  InsurancePolicy, 
  InsuranceClaim, 
  InsuranceContribution, 
  InsuranceType,
  RiskType
} from '@/services/insurance/types';

interface InsuranceContextType {
  policies: InsurancePolicy[];
  claims: InsuranceClaim[];
  contributions: InsuranceContribution[];
  loadingPolicies: boolean;
  loadingClaims: boolean;
  loadingContributions: boolean;
  createBlockchainPolicy: (
    coverageAmount: number,
    riskType: RiskType,
    duration: number
  ) => Promise<InsurancePolicy | null>;
  createP2PContribution: (
    poolId: string,
    amount: number,
    token: string
  ) => Promise<InsuranceContribution | null>;
  createFullCoveragePolicy: (
    coverageAmount: number
  ) => Promise<InsurancePolicy | null>;
  cancelPolicy: (policyId: string) => Promise<boolean>;
  withdrawContribution: (contributionId: string, amount: number) => Promise<boolean>;
  createClaim: (
    policyId: string,
    amount: number,
    reason: string,
    evidence: string
  ) => Promise<InsuranceClaim | null>;
}

const InsuranceContext = createContext<InsuranceContextType | undefined>(undefined);

export const InsuranceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isConnected, account } = useWalletConnection();
  const { addFunds, balance } = useWallet();
  
  const [policies, setPolicies] = useState<InsurancePolicy[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [contributions, setContributions] = useState<InsuranceContribution[]>([]);
  
  const [loadingPolicies, setLoadingPolicies] = useState(false);
  const [loadingClaims, setLoadingClaims] = useState(false);
  const [loadingContributions, setLoadingContributions] = useState(false);
  
  // Load policies and other data when wallet is connected
  useEffect(() => {
    if (isConnected && account) {
      loadUserInsuranceData();
    } else {
      // Clear data when wallet is disconnected
      setPolicies([]);
      setClaims([]);
      setContributions([]);
    }
  }, [isConnected, account]);
  
  const loadUserInsuranceData = async () => {
    if (!isConnected || !account) return;
    
    setLoadingPolicies(true);
    setLoadingClaims(true);
    setLoadingContributions(true);
    
    try {
      // In a real app, we would fetch these from an API or blockchain
      // For now, we'll use localStorage to simulate persistence
      const storedPolicies = localStorage.getItem(`insurance_policies_${account}`);
      const storedClaims = localStorage.getItem(`insurance_claims_${account}`);
      const storedContributions = localStorage.getItem(`insurance_contributions_${account}`);
      
      if (storedPolicies) {
        setPolicies(JSON.parse(storedPolicies));
      }
      
      if (storedClaims) {
        setClaims(JSON.parse(storedClaims));
      }
      
      if (storedContributions) {
        setContributions(JSON.parse(storedContributions));
      }
    } catch (error) {
      console.error("Error loading insurance data:", error);
      toast({
        title: "Erro ao carregar dados",
        description: "Não foi possível carregar seus dados de seguro.",
        variant: "destructive",
      });
    } finally {
      setLoadingPolicies(false);
      setLoadingClaims(false);
      setLoadingContributions(false);
    }
  };
  
  const saveUserInsuranceData = () => {
    if (!isConnected || !account) return;
    
    try {
      localStorage.setItem(`insurance_policies_${account}`, JSON.stringify(policies));
      localStorage.setItem(`insurance_claims_${account}`, JSON.stringify(claims));
      localStorage.setItem(`insurance_contributions_${account}`, JSON.stringify(contributions));
    } catch (error) {
      console.error("Error saving insurance data:", error);
    }
  };
  
  // Save data whenever it changes
  useEffect(() => {
    saveUserInsuranceData();
  }, [policies, claims, contributions, account]);
  
  const createBlockchainPolicy = async (
    coverageAmount: number,
    riskType: RiskType,
    duration: number
  ): Promise<InsurancePolicy | null> => {
    if (!isConnected || !account) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para criar uma apólice.",
        variant: "destructive",
      });
      return null;
    }
    
    // Calculate premium (5% + 0.5% oracle fee + 0.25% network fee)
    const basePremium = coverageAmount * 0.05;
    const oracleFee = coverageAmount * 0.005;
    const networkFee = coverageAmount * 0.0025;
    const totalPremium = basePremium + oracleFee + networkFee;
    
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
      
      setPolicies(prev => [...prev, newPolicy]);
      
      toast({
        title: "Apólice criada com sucesso",
        description: `Sua apólice de $${coverageAmount.toFixed(2)} foi criada e um NFT foi gerado.`,
      });
      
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
  
  const createP2PContribution = async (
    poolId: string,
    amount: number,
    token: string
  ): Promise<InsuranceContribution | null> => {
    if (!isConnected || !account) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para contribuir para o pool.",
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
      
      setContributions(prev => [...prev, newContribution]);
      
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
  
  const createFullCoveragePolicy = async (
    coverageAmount: number
  ): Promise<InsurancePolicy | null> => {
    if (!isConnected || !account) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para criar uma apólice.",
        variant: "destructive",
      });
      return null;
    }
    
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
      
      setPolicies(prev => [...prev, newPolicy]);
      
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
  
  const cancelPolicy = async (policyId: string): Promise<boolean> => {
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
  
  const withdrawContribution = async (contributionId: string, amount: number): Promise<boolean> => {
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
        setContributions(prev => prev.filter(c => c.id !== contributionId));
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
  
  const createClaim = async (
    policyId: string,
    amount: number,
    reason: string,
    evidence: string
  ): Promise<InsuranceClaim | null> => {
    if (!isConnected || !account) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para criar um sinistro.",
        variant: "destructive",
      });
      return null;
    }
    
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
      
      setClaims(prev => [...prev, newClaim]);
      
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
  
  const value: InsuranceContextType = {
    policies,
    claims,
    contributions,
    loadingPolicies,
    loadingClaims,
    loadingContributions,
    createBlockchainPolicy,
    createP2PContribution,
    createFullCoveragePolicy,
    cancelPolicy,
    withdrawContribution,
    createClaim
  };

  return (
    <InsuranceContext.Provider value={value}>
      {children}
    </InsuranceContext.Provider>
  );
};

export const useInsurance = () => {
  const context = useContext(InsuranceContext);
  if (context === undefined) {
    throw new Error("useInsurance must be used within an InsuranceProvider");
  }
  return context;
};
