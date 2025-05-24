
import { useState } from "react";
import { useInsurance } from "@/hooks/useInsurance";
import { useInsurancePools } from "@/hooks/useInsurancePools";
import { useWallet } from "@/contexts/WalletContext";
import { useInsuranceConfirmation } from "./useInsuranceConfirmation";
import { InsurancePool } from "@/services/insurance/types";

export interface YieldCalculation {
  apy: number;
  yield: number;
  fee: number;
  final: number;
  daily: number;
  weekly: number;
  monthly: number;
  annual: number;
}

// Minimum contribution amount per token
const MIN_CONTRIBUTION = {
  USDC: 100,
  USDT: 100,
  DAI: 100,
  ETH: 0.05,
  BTC: 0.001
};

export function useP2PInsurance() {
  const { createP2PContribution, isDemoMode, contributions } = useInsurance();
  const { pools, loading } = useInsurancePools();
  const { balance } = useWallet();
  const confirmation = useInsuranceConfirmation();
  
  const [selectedPool, setSelectedPool] = useState<string>("pool-1");
  const [contributionAmount, setContributionAmount] = useState<string>("");
  const [selectedToken, setSelectedToken] = useState<string>("USDC");
  const [lockPeriod, setLockPeriod] = useState<number>(30);
  
  const safePools = pools || [];
  
  const isAmountValid = (): boolean => {
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount)) return false;
    
    const minAmount = MIN_CONTRIBUTION[selectedToken];
    if (!minAmount) return true;
    
    return amount >= minAmount;
  };
  
  const calculateYield = (): YieldCalculation => {
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount)) return { 
      apy: 0, yield: 0, fee: 0, final: 0, 
      daily: 0, weekly: 0, monthly: 0, annual: 0 
    };
    
    const selectedPoolData = safePools.find(p => p.id === selectedPool);
    const apy = selectedPoolData?.averageAPY || 8.5;
    const yearlyYield = amount * (apy / 100);
    const serviceFee = yearlyYield * 0.01;
    const finalYield = yearlyYield - serviceFee;
    
    const dailyYield = finalYield / 365;
    const weeklyYield = finalYield / 52;
    const monthlyYield = finalYield / 12;
    const annualYield = finalYield;
    
    return {
      apy,
      yield: yearlyYield,
      fee: serviceFee,
      final: finalYield,
      daily: dailyYield,
      weekly: weeklyYield,
      monthly: monthlyYield,
      annual: annualYield
    };
  };
  
  const handleJoinPool = async () => {
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount) || amount <= 0) return;
    
    const minAmount = MIN_CONTRIBUTION[selectedToken];
    if (minAmount && amount < minAmount) {
      return;
    }

    const selectedPoolData = safePools.find(p => p.id === selectedPool);
    
    // Show confirmation dialog
    confirmation.showConfirmation(
      {
        type: 'p2p',
        amount,
        token: selectedToken,
        poolName: selectedPoolData?.name || 'Pool Desconhecido',
        apy: selectedPoolData?.averageAPY || 8.5
      },
      async () => {
        const contribution = await createP2PContribution(selectedPool, amount, selectedToken);
        if (contribution) {
          setContributionAmount("");
        }
      }
    );
  };
  
  const getCurrentPoolContributions = () => {
    return contributions.filter(c => c.poolId === selectedPool);
  };
  
  const calculateTotalPoolValue = (): number => {
    const selectedPoolData = safePools.find(p => p.id === selectedPool);
    return selectedPoolData?.totalValue || 0;
  };
  
  const calculateUserPoolShare = (): number => {
    const userContributions = getCurrentPoolContributions();
    const totalUserAmount = userContributions.reduce((sum, c) => sum + c.amount, 0);
    
    const totalPoolValue = calculateTotalPoolValue();
    if (totalPoolValue === 0) return 0;
    
    return (totalUserAmount / totalPoolValue) * 100;
  };
  
  return {
    selectedPool,
    setSelectedPool,
    contributionAmount,
    setContributionAmount,
    selectedToken,
    setSelectedToken,
    lockPeriod,
    setLockPeriod,
    isLoading: confirmation.isLoading,
    isDemoMode,
    pools: safePools,
    loading,
    yieldDetails: calculateYield(),
    handleJoinPool,
    isAmountValid,
    userContributions: getCurrentPoolContributions(),
    userPoolShare: calculateUserPoolShare(),
    currentBalance: balance,
    confirmation,
    joinP2PInsurancePool: async (amount: number, asset: string) => {
      console.log(`Mock joining P2P pool with ${amount} ${asset}`);
      return {
        id: "mock-position-id",
        amount,
        asset,
        timestamp: new Date().toISOString()
      };
    },
    error: null
  };
}
