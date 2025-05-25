
import { useState, useEffect } from 'react';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { toast } from "@/components/ui/use-toast";
import { 
  InsurancePolicy,
  InsuranceClaim,
  InsuranceContribution
} from '@/services/insurance/types';
import { v4 as uuidv4 } from 'uuid';

// Empty demo data - no pre-loaded policies, claims, or contributions
const demoInsurancePolicies: InsurancePolicy[] = [];
const demoClaims: InsuranceClaim[] = [];
const demoContributions: InsuranceContribution[] = [];

// Enable demo mode for testing without wallet connection
const isDemoMode = true;

export function useInsuranceData(isDemoMode = false, effectiveAccount?: string) {
  const { isConnected, account } = useWalletConnection();
  
  const [policies, setPolicies] = useState<InsurancePolicy[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  const [contributions, setContributions] = useState<InsuranceContribution[]>([]);
  
  const [loadingPolicies, setLoadingPolicies] = useState(false);
  const [loadingClaims, setLoadingClaims] = useState(false);
  const [loadingContributions, setLoadingContributions] = useState(false);
  
  // Initialize demo data (now empty)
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
