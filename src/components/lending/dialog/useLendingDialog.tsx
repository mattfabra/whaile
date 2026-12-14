import { useState, useEffect } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { 
  getTokenAPY, 
  calculateProjectedEarnings,
  getTokenLiquidity
} from "@/services/crypto/lending";  // Updated import
import { toast } from "sonner";
import { uiT, uiTf } from "@/lib/i18n/messages";

export function useLendingDialog(token: string, onClose: () => void) {
  const [amount, setAmount] = useState("");
  const [invalidAmount, setInvalidAmount] = useState(false);
  const [loading, setLoading] = useState(false);
  const { assets, createLendingPosition } = useWallet();
  const { prices } = useCryptoPrices();
  
  // Get APY for the token
  const apy = getTokenAPY(token);
  
  // Find user's asset
  const userAsset = assets.find(asset => asset.symbol === token);
  const maxAmount = userAsset?.amount || 0;
  
  // Calculate projected earnings for different time periods
  const [projectedEarnings, setProjectedEarnings] = useState({
    daily: 0,
    weekly: 0,
    monthly: 0,
    yearly: 0
  });
  
  // Get token price
  const tokenPrice = prices.find(p => p.symbol === token)?.price || 0;
  
  // Calculate pool liquidity
  const poolLiquidity = getTokenLiquidity(token);
  const formattedLiquidity = new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(poolLiquidity);

  // Calculate projected earnings whenever amount changes
  useEffect(() => {
    const numAmount = parseFloat(amount) || 0;
    if (numAmount > 0) {
      setProjectedEarnings({
        daily: calculateProjectedEarnings(numAmount, apy, 1),
        weekly: calculateProjectedEarnings(numAmount, apy, 7),
        monthly: calculateProjectedEarnings(numAmount, apy, 30),
        yearly: calculateProjectedEarnings(numAmount, apy, 365)
      });
    } else {
      setProjectedEarnings({ daily: 0, weekly: 0, monthly: 0, yearly: 0 });
    }
  }, [amount, apy]);
  
  // Handle amount change
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Only allow numbers and one decimal point
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setAmount(value);
      
      // Validate amount
      const numValue = parseFloat(value) || 0;
      setInvalidAmount(numValue <= 0 || numValue > maxAmount);
    }
  };
  
  // Handle max button click
  const handleMaxClick = () => {
    if (maxAmount > 0) {
      setAmount(maxAmount.toString());
      setInvalidAmount(false);
    }
  };
  
  // Handle confirm button click
  const handleConfirm = async () => {
    const numAmount = parseFloat(amount);
    
    if (isNaN(numAmount) || numAmount <= 0 || numAmount > maxAmount) {
      setInvalidAmount(true);
      return;
    }
    
    setLoading(true);
    try {
      const success = await createLendingPosition(token, numAmount, apy);
      
      if (success) {
        toast.success(uiTf("lend.toast.createdAmount", numAmount, token));
        onClose();
      } else {
        toast.error(uiT("lend.toast.createPositionFail"));
      }
    } catch (error) {
      console.error("Error confirming lending:", error);
      toast.error(uiT("lend.toast.processError"));
    } finally {
      setLoading(false);
    }
  };
  
  // Calculate token value in USD
  const amountUSD = (parseFloat(amount) || 0) * tokenPrice;
  const formattedAmountUSD = new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amountUSD);

  // Calculate total amount after 1 year
  const totalAfterYear = (parseFloat(amount) || 0) + projectedEarnings.yearly;
  
  // Format numbers with thousands separator
  const formatNumber = (value: number): string => {
    return value.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  return {
    amount,
    invalidAmount,
    loading,
    maxAmount,
    projectedEarnings,
    apy,
    tokenPrice,
    poolLiquidity,
    formattedLiquidity,
    amountUSD,
    formattedAmountUSD,
    totalAfterYear,
    formatNumber,
    handleAmountChange,
    handleMaxClick,
    handleConfirm
  };
}
