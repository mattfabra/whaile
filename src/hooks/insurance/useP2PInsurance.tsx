
import { useState } from "react";
import { useInsurance } from "@/hooks/useInsurance";
import { useInsurancePools } from "@/hooks/useInsurancePools";
import { InsurancePool } from "@/services/insurance/types";

export interface YieldCalculation {
  apy: number;
  yield: number;
  fee: number;
  final: number;
}

export function useP2PInsurance() {
  const { createP2PContribution, isDemoMode } = useInsurance();
  const { pools, loading } = useInsurancePools();
  
  const [selectedPool, setSelectedPool] = useState<string>("pool-1");
  const [contributionAmount, setContributionAmount] = useState<string>("");
  const [selectedToken, setSelectedToken] = useState<string>("USDC");
  const [isLoading, setIsLoading] = useState(false);
  const [lockPeriod, setLockPeriod] = useState<number>(30);
  
  // Garantindo que pools seja sempre um array, mesmo se for undefined
  const safePools = pools || [];
  
  // Calculate estimated yield based on pool APY
  const calculateYield = (): YieldCalculation => {
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount)) return { apy: 0, yield: 0, fee: 0, final: 0 };
    
    const selectedPoolData = safePools.find(p => p.id === selectedPool);
    const apy = selectedPoolData?.averageAPY || 8.5;
    const yearlyYield = amount * (apy / 100);
    const serviceFee = yearlyYield * 0.01; // 1% service fee
    const finalYield = yearlyYield - serviceFee;
    
    return {
      apy,
      yield: yearlyYield,
      fee: serviceFee,
      final: finalYield
    };
  };
  
  const handleJoinPool = async () => {
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount) || amount <= 0) return;
    
    setIsLoading(true);
    try {
      const contribution = await createP2PContribution(selectedPool, amount, selectedToken);
      if (contribution) {
        setContributionAmount("");
      }
    } finally {
      setIsLoading(false);
    }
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
    isLoading,
    isDemoMode,
    pools: safePools,
    loading,
    yieldDetails: calculateYield(),
    handleJoinPool,
    // Keep the original method for backward compatibility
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
