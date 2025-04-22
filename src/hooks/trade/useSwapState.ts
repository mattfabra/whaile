
import { useState, useMemo } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { CryptoPrice } from "@/services/crypto/types";

export const useSwapState = (
  selectedCrypto: string,
  targetCrypto: string,
  amount: string,
  prices: CryptoPrice[]
) => {
  const { assets } = useWallet();
  const [slippage] = useState<number>(1.0);

  const userAsset = useMemo(() => {
    if (!selectedCrypto) return null;
    return assets.find(asset => asset.symbol.toUpperCase() === selectedCrypto.toUpperCase());
  }, [selectedCrypto, assets]);

  const selectedCryptoPrice = useMemo(() => {
    if (!selectedCrypto) return 0;
    const price = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    return price;
  }, [selectedCrypto, prices]);

  const targetCryptoPrice = useMemo(() => {
    if (!targetCrypto) return 0;
    const price = prices.find(c => c.symbol === targetCrypto)?.price || 0;
    return price;
  }, [targetCrypto, prices]);

  const calculatedValue = useMemo(() => {
    if (!selectedCrypto || !amount || isNaN(parseFloat(amount))) return null;
    
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return null;
    
    const value = numAmount * selectedCryptoPrice;
    
    return value > 0 ? value.toLocaleString('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2 
    }) : null;
  }, [selectedCrypto, amount, selectedCryptoPrice]);

  const estimatedTargetAmount = useMemo(() => {
    if (!selectedCrypto || !targetCrypto || !amount || isNaN(parseFloat(amount))) return null;
    if (targetCryptoPrice <= 0) return null;
    
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return null;
    
    // Get accurate USD value then divide by target price
    const usdValue = numAmount * selectedCryptoPrice;
    const targetAmount = usdValue / targetCryptoPrice;
    return targetAmount > 0 ? targetAmount.toFixed(8) : null;
  }, [selectedCrypto, targetCrypto, amount, selectedCryptoPrice, targetCryptoPrice]);

  const estimatedTargetValue = useMemo(() => {
    if (!targetCrypto || !estimatedTargetAmount) return null;
    
    const numAmount = parseFloat(estimatedTargetAmount);
    if (isNaN(numAmount) || targetCryptoPrice <= 0) return null;
    
    const value = numAmount * targetCryptoPrice;
    
    return value > 0 ? value.toLocaleString('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2 
    }) : null;
  }, [targetCrypto, estimatedTargetAmount, targetCryptoPrice]);

  const swapDetails = useMemo(() => {
    if (!selectedCrypto || !targetCrypto || !amount || !estimatedTargetAmount) {
      return { fee: 0, slippageAmount: 0, netAmount: 0 };
    }
    
    const estimatedAmount = parseFloat(estimatedTargetAmount);
    
    if (isNaN(estimatedAmount)) {
      return { fee: 0, slippageAmount: 0, netAmount: 0 };
    }
    
    const fee = 0.005 * estimatedAmount;
    const slippageAmount = (slippage / 100) * estimatedAmount;
    const netAmount = estimatedAmount - fee - slippageAmount;
    
    return { fee, slippageAmount, netAmount };
  }, [selectedCrypto, targetCrypto, amount, estimatedTargetAmount, slippage]);

  const hasSufficientBalance = useMemo(() => {
    if (!selectedCrypto || !amount) return false;
    
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return false;
    
    if (!userAsset) return false;
    
    // Add a small buffer (0.000001) to account for floating point errors
    return userAsset.amount >= numAmount - 0.000001;
  }, [selectedCrypto, amount, userAsset]);

  return {
    userAsset,
    selectedCryptoPrice,
    targetCryptoPrice,
    calculatedValue,
    estimatedTargetAmount,
    estimatedTargetValue,
    swapDetails,
    hasSufficientBalance
  };
};
