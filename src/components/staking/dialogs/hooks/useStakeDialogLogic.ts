
import { useState, useEffect } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { 
  calculateProjectedEarnings, 
  getDynamicApy 
} from "@/services/crypto/stakingYieldService";

interface UseStakeDialogLogicProps {
  selectedAsset: string;
  open: boolean;
}

export const useStakeDialogLogic = ({ selectedAsset, open }: UseStakeDialogLogicProps) => {
  const { assets, createStakingPosition } = useWallet();
  const { prices } = useCryptoPrices();
  
  const [amount, setAmount] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [percentage, setPercentage] = useState<number>(100);
  const [lockPeriod, setLockPeriod] = useState<number>(30);
  const [dynamicApy, setDynamicApy] = useState<number>(5);
  
  const asset = assets.find(a => a.symbol === selectedAsset);
  const maxAmount = asset?.amount || 0;
  const calculatedAmount = (maxAmount * percentage) / 100;
  
  // Get dynamic APY based on selected asset, amount, and lock period
  useEffect(() => {
    if (selectedAsset && open) {
      const numAmount = parseFloat(amount) || calculatedAmount || 0;
      const apy = getDynamicApy(selectedAsset, numAmount, lockPeriod);
      setDynamicApy(apy);
    }
  }, [selectedAsset, amount, calculatedAmount, lockPeriod, open]);
  
  // Update amount when percentage changes and initialize with calculated amount
  useEffect(() => {
    if (maxAmount > 0) {
      const newAmount = calculatedAmount.toString();
      setAmount(newAmount);
    }
  }, [percentage, maxAmount, calculatedAmount]);
  
  // Initialize amount when dialog opens
  useEffect(() => {
    if (open && maxAmount > 0 && !amount) {
      setAmount(calculatedAmount.toString());
    }
  }, [open, maxAmount, calculatedAmount, amount]);
  
  const handleStake = async (onClose: () => void) => {
    if (!selectedAsset || !amount) return;
    
    try {
      setIsSubmitting(true);
      await createStakingPosition(selectedAsset, parseFloat(amount), dynamicApy);
      onClose();
    } catch (error) {
      console.error("Error creating staking position:", error);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Calculate projected earnings - use calculatedAmount as fallback
  const effectiveAmount = parseFloat(amount) || calculatedAmount || 0;
  const projectedEarnings = calculateProjectedEarnings(
    effectiveAmount,
    dynamicApy,
    lockPeriod
  );
  
  // Get token price
  const getTokenPrice = () => {
    const priceData = prices?.find(p => p.symbol === selectedAsset);
    return priceData?.price || 0;
  };
  
  const calculateUsdValue = (tokenAmount: number) => {
    return tokenAmount * getTokenPrice();
  };

  return {
    amount,
    setAmount,
    isSubmitting,
    percentage,
    setPercentage,
    lockPeriod,
    setLockPeriod,
    dynamicApy,
    maxAmount,
    effectiveAmount,
    projectedEarnings,
    handleStake,
    calculateUsdValue
  };
};
