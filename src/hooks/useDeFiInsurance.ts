import { useState, useMemo } from "react";
import { RiskType } from "@/services/insurance/types";
import { useInsurance } from "@/hooks/useInsurance";
import { useWallet } from "@/contexts/WalletContext";
import { useInsuranceConfirmation } from "./insurance/useInsuranceConfirmation";
import { useP2PInsurance } from "@/hooks/useP2PInsurance";
import { toast } from "@/hooks/use-toast";
import { Asset } from "@/types/wallet";
import { useCryptoPrice } from "@/services/crypto/priceHooks";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";

export const useDeFiInsurance = () => {
  const { createBlockchainPolicy, isDemoMode, createP2PContribution } = useInsurance();
  const wallet = useWallet();
  const { balance, assets, sellAsset } = wallet;
  const blockchainConfirmation = useInsuranceConfirmation();
  const p2pConfirmation = useInsuranceConfirmation();
  
  // Blockchain Insurance State
  const [coverageAmount, setCoverageAmount] = useState<string>("");
  const [riskType, setRiskType] = useState<RiskType>("smartContract");
  const [duration, setDuration] = useState<number>(30);
  const [paymentAsset, setPaymentAsset] = useState<string>("USDT");
  
  // P2P Insurance State
  const [selectedPool, setSelectedPool] = useState<string>("");
  const [contributionAmount, setContributionAmount] = useState<string>("");
  const [contributionToken, setContributionToken] = useState<string>("USDT");
  const [lockPeriod, setLockPeriod] = useState<number>(90);
  
  const p2pInsurance = useP2PInsurance();
  
  // Get real-time price for selected payment asset
  const { price: tokenPrice } = useCryptoPrice(paymentAsset);
  
  // Available assets for payment (filter out assets with very small amounts)
  const availableAssets = useMemo(() => {
    return assets.filter(asset => asset.amount > 0.001);
  }, [assets]);
  
  // Get selected payment asset details
  const selectedPaymentAsset = useMemo(() => {
    return availableAssets.find(asset => asset.symbol === paymentAsset) || availableAssets[0];
  }, [availableAssets, paymentAsset]);
  
  // Get available balance of the selected payment asset (considering collateral locks)
  const availablePaymentBalance = useMemo(() => {
    if (!selectedPaymentAsset) return 0;
    return collateralManagementService.getAvailableBalance(
      selectedPaymentAsset.symbol,
      selectedPaymentAsset.amount
    );
  }, [selectedPaymentAsset]);
  
  const calculatePremium = () => {
    const amount = parseFloat(coverageAmount);
    if (isNaN(amount) || !selectedPaymentAsset || !tokenPrice?.price) {
      return { base: 0, oracle: 0, network: 0, total: 0, totalUSD: 0 };
    }
    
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
    
    // Convert to selected payment asset using real-time price
    const assetPrice = tokenPrice.price;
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
      premiumDetails.total <= availablePaymentBalance &&
      !blockchainConfirmation.isLoading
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
  
  const handleBlockchainPurchase = async () => {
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
    blockchainConfirmation.showConfirmation(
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
        
        // Create policy with token and price info
        const policy = await createBlockchainPolicy(
          amount, 
          riskType, 
          durationInSeconds,
          selectedPaymentAsset?.symbol || 'USDT',
          tokenPrice?.price || 1
        );
        
        if (policy) {
          setCoverageAmount("");
          toast({
            title: isDemoMode ? "Seguro blockchain adquirido (Demo)" : "Seguro blockchain adquirido",
            description: `Você adquiriu uma cobertura de $${formatNumber(amount)} contra ${riskTypeLabels[riskType]}. Prêmio: ${formatNumber(premiumDetails.total)} ${selectedPaymentAsset?.symbol}`,
          });
        }
      }
    );
  };
  
  const handleJoinPool = async () => {
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Valor inválido",
        description: "Por favor, insira um valor de contribuição válido.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedPool) {
      toast({
        title: "Pool não selecionado",
        description: "Por favor, selecione um pool para contribuir.",
        variant: "destructive",
      });
      return;
    }

    // Show P2P confirmation dialog
    p2pConfirmation.showConfirmation(
      {
        type: 'p2p',
        amount: amount,
        token: contributionToken
      },
      async () => {
        console.log("Executing P2P contribution");
        
        const contribution = await createP2PContribution(selectedPool, amount, contributionToken);
        if (contribution) {
          setContributionAmount("");
          toast({
            title: isDemoMode ? "Contribuição P2P realizada (Demo)" : "Contribuição P2P realizada",
            description: `Você contribuiu $${formatNumber(amount)} para o pool selecionado.`,
          });
        }
      }
    );
  };

  // Calculate current balance based on selected payment asset (available balance)
  const getCurrentBalance = () => {
    return availablePaymentBalance;
  };

  return {
    // Blockchain Insurance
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
    isLoading: blockchainConfirmation.isLoading,
    premiumDetails,
    handleBlockchainPurchase,
    isDemoMode,
    currentBalance: getCurrentBalance(),
    formatNumber,
    canPurchase: canPurchase(),
    blockchainConfirmation,
    
    // P2P Insurance
    pools: p2pInsurance.pools,
    selectedPool,
    setSelectedPool,
    contributionAmount,
    setContributionAmount,
    contributionToken,
    setContributionToken,
    lockPeriod,
    setLockPeriod,
    yieldDetails: p2pInsurance.yieldDetails,
    userPoolShare: p2pInsurance.userPoolShare,
    handleJoinPool,
    p2pConfirmation,
    isP2PLoading: p2pConfirmation.isLoading,
    poolsLoading: p2pInsurance.loading
  };
};