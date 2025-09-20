
import { useState, useMemo } from "react";
import { RiskType } from "@/services/insurance/types";
import { useInsurance } from "@/hooks/useInsurance";
import { useWallet } from "@/contexts/WalletContext";
import { useInsuranceConfirmation } from "./insurance/useInsuranceConfirmation";
import { toast } from "@/hooks/use-toast";
import { Asset } from "@/types/wallet";

export const useBlockchainInsurance = () => {
  const { createBlockchainPolicy, isDemoMode } = useInsurance();
  const { balance, assets, sellAsset } = useWallet();
  const confirmation = useInsuranceConfirmation();
  
  const [coverageAmount, setCoverageAmount] = useState<string>("");
  const [riskType, setRiskType] = useState<RiskType>("smartContract");
  const [duration, setDuration] = useState<number>(30);
  const [paymentAsset, setPaymentAsset] = useState<string>("USDT");
  
  // Available assets for payment (filter out assets with very small amounts)
  const availableAssets = useMemo(() => {
    return assets.filter(asset => asset.amount > 0.001);
  }, [assets]);
  
  // Get selected payment asset details
  const selectedPaymentAsset = useMemo(() => {
    return availableAssets.find(asset => asset.symbol === paymentAsset) || availableAssets[0];
  }, [availableAssets, paymentAsset]);
  
  // Mock USD prices for crypto assets (in a real app, this would come from an API)
  const getAssetUSDPrice = (symbol: string): number => {
    const prices: Record<string, number> = {
      'USDT': 1.0,
      'USDC': 1.0,
      'BTC': 45000,
      'ETH': 2500,
      'BNB': 300,
      'ADA': 0.5,
      'SOL': 100,
      'DOT': 8,
      'LINK': 15,
      'MATIC': 1.2,
    };
    return prices[symbol] || 1;
  };
  
  const calculatePremium = () => {
    const amount = parseFloat(coverageAmount);
    if (isNaN(amount) || !selectedPaymentAsset) return { base: 0, oracle: 0, network: 0, total: 0, totalUSD: 0 };
    
    // Base premium rate varies by risk type and duration
    let baseRate = 0.05; // 5% base rate
    
    // Risk type multipliers
    const riskMultipliers = {
      smartContract: 1.0,
      oracleFailure: 1.2,
      privateKeyLoss: 2.0,
      flightDelay: 1.1
    };
    
    // Duration multipliers (longer = cheaper per day)
    const durationMultipliers = {
      30: 1.0,
      60: 0.9,
      90: 0.8,
      180: 0.7,
      365: 0.6
    };
    
    const riskMultiplier = riskMultipliers[riskType] || 1.0;
    const durationMultiplier = durationMultipliers[duration as keyof typeof durationMultipliers] || 1.0;
    
    const adjustedRate = baseRate * riskMultiplier * durationMultiplier;
    
    // Calculate premium in USD first
    const basePremiumUSD = amount * adjustedRate;
    const oracleFeeUSD = amount * 0.005; // 0.5%
    const networkFeeUSD = amount * 0.0025; // 0.25%
    const totalPremiumUSD = basePremiumUSD + oracleFeeUSD + networkFeeUSD;
    
    // Convert to selected payment asset
    const assetPrice = getAssetUSDPrice(selectedPaymentAsset.symbol);
    const basePremium = basePremiumUSD / assetPrice;
    const oracleFee = oracleFeeUSD / assetPrice;
    const networkFee = networkFeeUSD / assetPrice;
    const totalPremium = totalPremiumUSD / assetPrice;
    
    return {
      base: basePremium,
      oracle: oracleFee,
      network: networkFee,
      total: totalPremium,
      totalUSD: totalPremiumUSD
    };
  };
  
  const premiumDetails = calculatePremium();
  
  const canPurchase = () => {
    const amount = parseFloat(coverageAmount || "0");
    return (
      amount > 0 &&
      premiumDetails.total > 0 &&
      selectedPaymentAsset &&
      premiumDetails.total <= selectedPaymentAsset.amount &&
      !confirmation.isLoading
    );
  };
  
  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(2) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(2) + 'K';
    } else if (num < 0.01) {
      return num.toFixed(6);
    } else {
      return num.toFixed(2);
    }
  };
  
  const handlePurchase = async () => {
    const amount = parseFloat(coverageAmount);
    console.log("Purchase button clicked with amount:", amount);
    
    if (isNaN(amount) || amount <= 0) {
      console.log("Invalid amount, not proceeding");
      toast({
        title: "Valor inválido",
        description: "Por favor, insira um valor de cobertura válido.",
        variant: "destructive",
      });
      return;
    }

    const riskTypeLabels = {
      smartContract: "Smart Contract",
      oracleFailure: "Oracle Failure",
      privateKeyLoss: "Private Key Loss",
      flightDelay: "Flight Delay"
    };

    console.log("Showing confirmation dialog for blockchain insurance");

    // Show confirmation dialog
    confirmation.showConfirmation(
      {
        type: 'blockchain',
        amount: premiumDetails.total,
        coverageAmount: amount,
        premium: premiumDetails.total,
        riskType: riskTypeLabels[riskType],
        duration: `${duration} dias`,
        token: selectedPaymentAsset?.symbol || 'USDT'
      },
      async () => {
        console.log("Executing blockchain policy creation");
        const durationInSeconds = duration * 24 * 60 * 60;
        
        // Deduct premium from selected asset
        if (selectedPaymentAsset) {
          await sellAsset(selectedPaymentAsset.symbol, premiumDetails.total, getAssetUSDPrice(selectedPaymentAsset.symbol));
        }
        
        const policy = await createBlockchainPolicy(amount, riskType, durationInSeconds);
        if (policy) {
          setCoverageAmount("");
          toast({
            title: isDemoMode ? "Seguro blockchain adquirido (Demo)" : "Seguro blockchain adquirido",
            description: `Você adquiriu uma cobertura de $${formatNumber(amount)} contra ${riskTypeLabels[riskType]}.`,
          });
        }
      }
    );
  };

  return {
    coverageAmount,
    setCoverageAmount,
    riskType,
    setRiskType,
    duration,
    setDuration,
    paymentAsset,
    setPaymentAsset,
    availableAssets,
    selectedPaymentAsset,
    isLoading: confirmation.isLoading,
    premiumDetails,
    handlePurchase,
    isDemoMode,
    currentBalance: balance,
    formatNumber,
    canPurchase: canPurchase(),
    confirmation,
    getAssetUSDPrice
  };
};
