
import { useState, useEffect } from 'react';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { toast } from "@/components/ui/use-toast";
import { 
  InsurancePolicy,
  InsuranceClaim,
  InsuranceContribution
} from '@/services/insurance/types';

export function useInsuranceData() {
  const { isConnected, account } = useWalletConnection();
  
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
  
  // Save data whenever it changes
  useEffect(() => {
    if (isConnected && account) {
      saveUserInsuranceData();
    }
  }, [policies, claims, contributions, account, isConnected]);
  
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
