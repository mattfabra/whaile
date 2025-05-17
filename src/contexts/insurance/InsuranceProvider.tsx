
import React, { createContext, useContext } from 'react';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { useWallet } from '@/contexts/WalletContext';
import { toast } from "@/components/ui/use-toast";
import { useInsuranceData } from './useInsuranceData';
import { createBlockchainPolicy } from './operations/blockchainPolicy';
import { createP2PContribution, withdrawContribution } from './operations/p2pContribution';
import { createFullCoveragePolicy } from './operations/fullCoveragePolicy';
import { cancelPolicy, createClaim } from './operations/policyManagement';
import { InsuranceContextType } from './types';

const InsuranceContext = createContext<InsuranceContextType | undefined>(undefined);

export const InsuranceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isConnected, account } = useWalletConnection();
  const { addFunds, balance } = useWallet();
  
  const {
    policies,
    setPolicies,
    claims,
    setClaims,
    contributions,
    setContributions,
    loadingPolicies,
    loadingClaims,
    loadingContributions
  } = useInsuranceData();
  
  const handleCreateBlockchainPolicy = async (
    coverageAmount: number,
    riskType: any,
    duration: number
  ) => {
    if (!isConnected || !account) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para criar uma apólice.",
        variant: "destructive",
      });
      return null;
    }
    
    return createBlockchainPolicy({
      account,
      coverageAmount,
      riskType,
      duration,
      balance,
      addFunds,
      policies,
      setPolicies
    });
  };
  
  const handleCreateP2PContribution = async (
    poolId: string,
    amount: number,
    token: string
  ) => {
    if (!isConnected || !account) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para contribuir para o pool.",
        variant: "destructive",
      });
      return null;
    }
    
    return createP2PContribution({
      account,
      poolId,
      amount,
      token,
      balance,
      addFunds,
      contributions,
      setContributions
    });
  };
  
  const handleCreateFullCoveragePolicy = async (coverageAmount: number) => {
    if (!isConnected || !account) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para criar uma apólice.",
        variant: "destructive",
      });
      return null;
    }
    
    return createFullCoveragePolicy({
      account,
      coverageAmount,
      balance,
      addFunds,
      policies,
      setPolicies
    });
  };
  
  const handleCancelPolicy = async (policyId: string) => {
    return cancelPolicy({
      policyId,
      policies,
      setPolicies,
      addFunds
    });
  };
  
  const handleWithdrawContribution = async (contributionId: string, amount: number) => {
    return withdrawContribution({
      contributionId,
      amount,
      addFunds,
      contributions,
      setContributions
    });
  };
  
  const handleCreateClaim = async (
    policyId: string,
    amount: number,
    reason: string,
    evidence: string
  ) => {
    if (!isConnected || !account) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para criar um sinistro.",
        variant: "destructive",
      });
      return null;
    }
    
    return createClaim({
      account,
      policyId,
      amount,
      reason,
      evidence,
      policies,
      claims,
      setClaims
    });
  };
  
  const value: InsuranceContextType = {
    policies,
    claims,
    contributions,
    loadingPolicies,
    loadingClaims,
    loadingContributions,
    createBlockchainPolicy: handleCreateBlockchainPolicy,
    createP2PContribution: handleCreateP2PContribution,
    createFullCoveragePolicy: handleCreateFullCoveragePolicy,
    cancelPolicy: handleCancelPolicy,
    withdrawContribution: handleWithdrawContribution,
    createClaim: handleCreateClaim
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
