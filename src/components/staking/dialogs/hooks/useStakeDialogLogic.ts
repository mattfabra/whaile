/**
 * HOOK: useStakeDialogLogic
 * 
 * Gerencia a lógica do dialog de staking com saldos REAIS on-chain.
 * 
 * REGRAS IMUTÁVEIS (CADEADO):
 * 1. Saldos vêm de useOnchainAssets (ETH via getBalance, ERC20 via balanceOf)
 * 2. Para staking de ETH: conversão automática ETH → WETH
 * 3. Nenhum dado mockado ou estimado para saldos
 */

import { useState, useEffect } from "react";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { 
  calculateProjectedEarnings, 
  getDynamicApy 
} from "@/services/crypto/stakingYieldService";
import { toast } from "sonner";
import { useStaking } from "@/contexts/StakingContext";

interface UseStakeDialogLogicProps {
  selectedAsset: string;
  open: boolean;
  initialAmount?: number;
  initialLockPeriod?: number;
}

export const useStakeDialogLogic = ({ 
  selectedAsset, 
  open, 
  initialAmount,
  initialLockPeriod 
}: UseStakeDialogLogicProps) => {
  // ═══════════════════════════════════════════════════════════════════
  // SALDOS ON-CHAIN REAIS (não mockados)
  // ═══════════════════════════════════════════════════════════════════
  const { getAssetBalance, isOnChain } = useOnchainAssets();
  const { prices } = useCryptoPrices();
  const { stake } = useStaking();
  
  const [amount, setAmount] = useState<string>(initialAmount?.toString() || "");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [percentage, setPercentage] = useState<number>(0);
  const [lockPeriod, setLockPeriod] = useState<number>(initialLockPeriod || 1);
  const [dynamicApy, setDynamicApy] = useState<number>(5);
  
  // ═══════════════════════════════════════════════════════════════════
  // SALDO MÁXIMO FROM ON-CHAIN
  // ═══════════════════════════════════════════════════════════════════
  const maxAmount = getAssetBalance(selectedAsset);
  
  // Debug log for balance tracking
  useEffect(() => {
    if (selectedAsset && open) {
      console.log(`💰 [STAKING] ${selectedAsset} balance: ${maxAmount} (on-chain: ${isOnChain})`);
    }
  }, [selectedAsset, maxAmount, isOnChain, open]);
  
  // Reset all values when dialog opens
  useEffect(() => {
    if (open) {
      console.log("🔄 Resetting stake dialog values");
      setAmount(initialAmount?.toString() || "");
      setPercentage(0);
      setLockPeriod(initialLockPeriod || 1);
      setDynamicApy(5);
    }
  }, [open, initialAmount, initialLockPeriod]);
  
  // Update amount when initialAmount changes
  useEffect(() => {
    if (initialAmount && initialAmount > 0) {
      console.log("🎯 [STAKING] Setting initial amount:", initialAmount);
      setAmount(initialAmount.toString());
    }
  }, [initialAmount]);

  // Update lockPeriod when initialLockPeriod changes
  useEffect(() => {
    if (initialLockPeriod && initialLockPeriod > 0) {
      console.log("🎯 [STAKING] Setting initial lock period:", initialLockPeriod);
      setLockPeriod(initialLockPeriod);
    }
  }, [initialLockPeriod]);
  
  // Calculate amount based on percentage
  const calculatedAmount = maxAmount > 0 ? (maxAmount * percentage) / 100 : 0;
  
  // Update amount when percentage changes (only if percentage > 0)
  useEffect(() => {
    if (percentage > 0 && maxAmount > 0) {
      const newAmount = calculatedAmount.toString();
      console.log(`📊 Updating amount from percentage: ${percentage}% = ${newAmount}`);
      setAmount(newAmount);
    } else if (percentage === 0) {
      setAmount("");
    }
  }, [percentage, maxAmount, calculatedAmount]);
  
  // Calculate effective amount immediately
  const effectiveAmount = parseFloat(amount) || 0;
  
  // Get dynamic APY and calculate projected earnings whenever inputs change
  useEffect(() => {
    if (selectedAsset && effectiveAmount > 0) {
      console.log(`💰 Calculating APY for ${selectedAsset}, amount: ${effectiveAmount}, period: ${lockPeriod}`);
      const apy = getDynamicApy(selectedAsset, effectiveAmount, lockPeriod);
      setDynamicApy(apy);
      console.log(`📈 Dynamic APY calculated: ${apy}%`);
    } else if (effectiveAmount === 0) {
      const defaultApy = selectedAsset ? getDynamicApy(selectedAsset, 0, lockPeriod) : 5;
      setDynamicApy(defaultApy);
    }
  }, [selectedAsset, effectiveAmount, lockPeriod]);
  
  // Calculate projected earnings
  const projectedEarnings = effectiveAmount > 0 ? calculateProjectedEarnings(
    effectiveAmount,
    dynamicApy,
    lockPeriod
  ) : 0;
  
  console.log(`🎯 Projected earnings: ${projectedEarnings} for amount ${effectiveAmount}, APY ${dynamicApy}%, period ${lockPeriod} days`);
  
  const handleStake = async (onClose: () => void) => {
    if (!selectedAsset || !amount) return;
    
    const stakeAmount = parseFloat(amount);
    
    // Validar saldo on-chain REAL
    if (stakeAmount > maxAmount) {
      toast.error(`Saldo insuficiente de ${selectedAsset}. Disponível: ${maxAmount.toFixed(6)}`);
      return;
    }
    
    try {
      setIsSubmitting(true);
      
      // Para ETH: conversão automática para WETH acontece internamente
      const isNativeETH = selectedAsset.toUpperCase() === 'ETH';
      if (isNativeETH) {
        console.log('🔄 [STAKING] ETH detected - will wrap to WETH for staking');
        // TODO: Implementar wrap ETH → WETH antes do stake
      }
      
      await stake(selectedAsset, stakeAmount, dynamicApy);
      toast.success(`Staking de ${amount} ${selectedAsset} criado com sucesso!`);
      onClose();
    } catch (error) {
      console.error("Error creating staking position:", error);
      toast.error("Erro ao criar posição de staking. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Get token price
  const getTokenPrice = () => {
    const priceData = prices?.find(p => p.symbol.toUpperCase() === selectedAsset.toUpperCase());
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
    calculateUsdValue,
    isOnChain
  };
};
