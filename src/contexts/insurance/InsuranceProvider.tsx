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

// Enable demo mode for testing without wallet connection
const isDemoMode = true;

const InsuranceContext = createContext<InsuranceContextType | undefined>(undefined);

export const InsuranceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isConnected, account } = useWalletConnection();
  const { addFunds, balance, assets } = useWallet();
  
  // Use demo account when in demo mode
  const effectiveAccount = isDemoMode ? 'demo-user' : account;
  
  // In demo mode, we'll use the USDT balance as fallback if main balance is low
  const getDemoBalance = () => {
    if (!isDemoMode) return balance;
    
    // If regular balance is sufficient, use it
    if (balance >= 100) return balance;
    
    // Otherwise, look for USDT in assets as fallback
    const usdtAsset = assets.find(asset => asset.symbol === 'USDT');
    return usdtAsset ? usdtAsset.value : balance;
  };
  
  // Get the effective balance (uses USDT as fallback in demo mode)
  const effectiveBalance = getDemoBalance();
  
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
  } = useInsuranceData(isDemoMode, effectiveAccount);
  
  const handleCreateBlockchainPolicy = async (
    coverageAmount: number,
    riskType: any,
    duration: number
  ) => {
    if (!isConnected && !isDemoMode) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para criar uma apólice.",
        variant: "destructive",
      });
      return null;
    }
    
    return createBlockchainPolicy({
      account: effectiveAccount,
      coverageAmount,
      riskType,
      duration,
      balance: effectiveBalance,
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
    if (!isConnected && !isDemoMode) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para contribuir para o pool.",
        variant: "destructive",
      });
      return null;
    }
    
    return createP2PContribution({
      account: effectiveAccount,
      poolId,
      amount,
      token,
      balance: effectiveBalance,
      addFunds,
      contributions,
      setContributions
    });
  };
  
  const handleCreateFullCoverage = async (coverageAmount: number) => {
    if (!isConnected && !isDemoMode) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para criar uma apólice.",
        variant: "destructive",
      });
      return null;
    }
    
    return createFullCoveragePolicy({
      account: effectiveAccount,
      coverageAmount,
      balance: effectiveBalance,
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
    if (!isConnected && !isDemoMode) {
      toast({
        title: "Carteira não conectada",
        description: "Conecte sua carteira para criar um sinistro.",
        variant: "destructive",
      });
      return null;
    }
    
    return createClaim({
      account: effectiveAccount,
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
    isDemoMode,
    createBlockchainPolicy: handleCreateBlockchainPolicy,
    createP2PContribution: handleCreateP2PContribution,
    createFullCoverage: handleCreateFullCoverage,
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
