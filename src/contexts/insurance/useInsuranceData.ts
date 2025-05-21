
import { useState, useEffect } from 'react';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { toast } from "@/components/ui/use-toast";
import { 
  InsurancePolicy,
  InsuranceClaim,
  InsuranceContribution
} from '@/services/insurance/types';
import { v4 as uuidv4 } from 'uuid';

// Demo data for testing without wallet connection
const demoInsurancePolicies: InsurancePolicy[] = [
  {
    id: '1',
    userId: 'demo-user',
    type: 'blockchain',
    coverageAmount: 5000,
    premium: 250,
    startDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days ago
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days in future
    active: true,
    coverageAssets: ['BTC', 'ETH'],
    riskType: 'smartContract'
  },
  {
    id: '2',
    userId: 'demo-user',
    type: 'p2p',
    coverageAmount: 2000,
    premium: 80,
    startDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
    endDate: new Date(Date.now() + 85 * 24 * 60 * 60 * 1000).toISOString(), // 85 days in future
    active: true,
    coverageAssets: ['USDC'],
    riskType: 'exchangeInsolvency'
  },
  {
    id: '3',
    userId: 'demo-user',
    type: 'fullCoverage',
    coverageAmount: 10000,
    premium: 600,
    startDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // Starts in 2 days
    endDate: new Date(Date.now() + 182 * 24 * 60 * 60 * 1000).toISOString(), // 6 months in future
    active: true,
    coverageAssets: ['BTC', 'ETH', 'USDC', 'USDT'],
    riskType: 'other'
  }
];

const demoClaims: InsuranceClaim[] = [
  {
    id: '1',
    policyId: '1',
    userId: 'demo-user',
    amount: 2500,
    reason: 'Smart contract vulnerability exploit',
    evidence: 'Transaction hash: 0x1234...',
    status: 'pending',
    votes: [],
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  }
];

const demoContributions: InsuranceContribution[] = [
  {
    id: '1',
    userId: 'demo-user',
    poolId: 'pool-1',
    amount: 1000,
    token: 'USDC',
    apy: 8.5,
    startDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    rewards: 23.29,
    poolShare: 0.05
  }
];

export function useInsuranceData(isDemoMode = false, effectiveAccount?: string) {
  const { isConnected, account } = useWalletConnection();
  
  const [policies, setPolicies] = useState<InsurancePolicy[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [contributions, setContributions] = useState<InsuranceContribution[]>([]);
  
  const [loadingPolicies, setLoadingPolicies] = useState(false);
  const [loadingClaims, setLoadingClaims] = useState(false);
  const [loadingContributions, setLoadingContributions] = useState(false);
  
  // Initialize demo data
  useEffect(() => {
    if (isDemoMode && !policies.length) {
      setPolicies(demoInsurancePolicies);
      setClaims(demoClaims);
      setContributions(demoContributions);
    }
  }, [isDemoMode, policies.length]);
  
  // Load policies and other data when wallet is connected
  useEffect(() => {
    if ((isConnected && account) || (isDemoMode && effectiveAccount)) {
      loadUserInsuranceData();
    } else if (!isDemoMode) {
      // Clear data when wallet is disconnected (but not in demo mode)
      setPolicies([]);
      setClaims([]);
      setContributions([]);
    }
  }, [isConnected, account, isDemoMode, effectiveAccount]);
  
  const loadUserInsuranceData = async () => {
    if ((!isConnected && !isDemoMode) || (!account && !effectiveAccount)) return;
    
    const userAccount = effectiveAccount || account;
    
    setLoadingPolicies(true);
    setLoadingClaims(true);
    setLoadingContributions(true);
    
    try {
      // In a real app, we would fetch these from an API or blockchain
      // For now, we'll use localStorage to simulate persistence
      // For demo mode, we've already loaded the data in the useEffect
      if (!isDemoMode) {
        const storedPolicies = localStorage.getItem(`insurance_policies_${userAccount}`);
        const storedClaims = localStorage.getItem(`insurance_claims_${userAccount}`);
        const storedContributions = localStorage.getItem(`insurance_contributions_${userAccount}`);
        
        if (storedPolicies) {
          setPolicies(JSON.parse(storedPolicies));
        }
        
        if (storedClaims) {
          setClaims(JSON.parse(storedClaims));
        }
        
        if (storedContributions) {
          setContributions(JSON.parse(storedContributions));
        }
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
  
  // Save data whenever it changes
  useEffect(() => {
    if ((isConnected && account) || (isDemoMode && effectiveAccount)) {
      saveUserInsuranceData();
    }
  }, [policies, claims, contributions, account, isConnected, isDemoMode, effectiveAccount]);
  
  const saveUserInsuranceData = () => {
    if ((!isConnected && !isDemoMode) || (!account && !effectiveAccount)) return;
    
    const userAccount = effectiveAccount || account;
    
    try {
      localStorage.setItem(`insurance_policies_${userAccount}`, JSON.stringify(policies));
      localStorage.setItem(`insurance_claims_${userAccount}`, JSON.stringify(claims));
      localStorage.setItem(`insurance_contributions_${userAccount}`, JSON.stringify(contributions));
    } catch (error) {
      console.error("Error saving insurance data:", error);
    }
  };
  
  return {
    policies,
    setPolicies,
    claims,
    setClaims,
    contributions,
    setContributions,
    loadingPolicies,
    loadingClaims,
    loadingContributions,
  };
}
