
import { useEffect } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { getAssetRiskFactor, getEstimatedApr } from "@/services/crypto";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";

interface BorrowingSummaryProps {
  asset: string;
  amount: string;
  collateralAsset: string;
  collateralAmount: string;
  simulatedInterest: number;
  onInterestUpdate?: (interest: number) => void;
}

export function BorrowingSummary({ 
  asset, 
  amount, 
  collateralAsset, 
  collateralAmount,
  simulatedInterest,
  onInterestUpdate 
}: BorrowingSummaryProps) {
  const { assets } = useWallet();
  const { prices } = useCryptoPrices();
  
  // Get dynamic APR based on market conditions
  const apr = getEstimatedApr(asset);
  
  // Calculate simulated interest when amount changes
  useEffect(() => {
    if (!amount || isNaN(parseFloat(amount))) {
      if (onInterestUpdate) onInterestUpdate(0);
      return;
    }
    
    const principal = parseFloat(amount);
    // Simple interest calculation for 30 days
    const estimatedInterest = principal * (apr / 100) * (30 / 365);
    
    if (onInterestUpdate) onInterestUpdate(estimatedInterest);
  }, [amount, apr, onInterestUpdate]);
  
  const getCurrentLTV = (): number => {
    if (!amount || !collateralAsset || !collateralAmount) return 0;
    
    const borrowAmount = parseFloat(amount);
    const collateralAmountValue = parseFloat(collateralAmount);
    
    const borrowAssetPrice = prices.find(p => p.symbol === asset)?.price || 1;
    const collateralAssetPrice = prices.find(p => p.symbol === collateralAsset)?.price || 1;
    
    const borrowValue = borrowAmount * borrowAssetPrice;
    const collateralValue = collateralAmountValue * collateralAssetPrice;
    
    return collateralValue > 0 ? (borrowValue / collateralValue) * 100 : 0;
  };

  return (
    <div className="bg-muted/50 rounded-md p-4 space-y-2">
      <div className="flex justify-between">
        <span className="text-sm">LTV (Loan-to-Value):</span>
        <span className={`font-medium ${getCurrentLTV() > 75 ? 'text-red-500' : 'text-green-500'}`}>
          {formatStakingNumber(getCurrentLTV())}%
        </span>
      </div>
      
      <div className="flex justify-between">
        <span className="text-sm">APR do empréstimo:</span>
        <span className="font-medium text-amber-500">{formatStakingNumber(apr)}%</span>
      </div>
      
      <div className="flex justify-between">
        <span className="text-sm">Total a pagar (30 dias):</span>
        <span className="font-medium">
          {formatStakingNumber(parseFloat(amount || "0") + simulatedInterest)} {asset}
        </span>
      </div>
    </div>
  );
}
