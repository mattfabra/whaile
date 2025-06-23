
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
  const [percentage, setPercentage] = useState<number>(0);
  const [lockPeriod, setLockPeriod] = useState<number>(1);
  const [dynamicApy, setDynamicApy] = useState<number>(5);
  
  const asset = assets.find(a => a.symbol === selectedAsset);
  const maxAmount = asset?.amount || 0;
  
  // Reset all values when dialog opens
  useEffect(() => {
    if (open) {
      setAmount("");
      setPercentage(0);
      setLockPeriod(1);
      setDynamicApy(5);
    }
  }, [open]);
  
  // Calculate amount based on percentage
  const calculatedAmount = maxAmount > 0 ? (maxAmount * percentage) / 100 : 0;
  
  // Update amount when percentage changes (only if percentage > 0)
  useEffect(() => {
    if (percentage > 0 && maxAmount > 0) {
      const newAmount = calculatedAmount.toString();
      setAmount(newAmount);
    } else if (percentage === 0) {
      setAmount("");
    }
  }, [percentage, maxAmount, calculatedAmount]);
  
  // Get dynamic APY based on selected asset, amount, and lock period
  useEffect(() => {
    if (selectedAsset && open) {
      const numAmount = parseFloat(amount) || 0;
      if (numAmount > 0) {
        const apy = getDynamicApy(selectedAsset, numAmount, lockPeriod);
        setDynamicApy(apy);
      }
    }
  }, [selectedAsset, amount, lockPeriod, open]);
  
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
  
  // Calculate effective amount and projected earnings
  const effectiveAmount = parseFloat(amount) || 0;
  const projectedEarnings = effectiveAmount > 0 ? calculateProjectedEarnings(
    effectiveAmount,
    dynamicApy,
    lockPeriod
  ) : 0;
  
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
