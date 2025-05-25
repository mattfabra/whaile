
import { useState } from "react";
import { RiskType } from "@/services/insurance/types";
import { useInsurance } from "@/hooks/useInsurance";
import { useWallet } from "@/contexts/WalletContext";
import { useInsuranceConfirmation } from "./insurance/useInsuranceConfirmation";
import { toast } from "@/hooks/use-toast";

export const useBlockchainInsurance = () => {
  const { createBlockchainPolicy, isDemoMode } = useInsurance();
  const { balance } = useWallet();
  const confirmation = useInsuranceConfirmation();
  
  const [coverageAmount, setCoverageAmount] = useState<string>("");
  const [riskType, setRiskType] = useState<RiskType>("smartContract");
  const [duration, setDuration] = useState<number>(30 * 24 * 60 * 60);
  
  const calculatePremium = () => {
    const amount = parseFloat(coverageAmount);
    if (isNaN(amount)) return { base: 0, oracle: 0, network: 0, total: 0 };
    
    const basePremium = amount * 0.05;
    const oracleFee = amount * 0.005;
    const networkFee = amount * 0.0025;
    const totalPremium = basePremium + oracleFee + networkFee;
    
    return {
      base: basePremium,
      oracle: oracleFee,
      network: networkFee,
      total: totalPremium
    };
  };
  
  const premiumDetails = calculatePremium();
  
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
      liquidationRisk: "Liquidation Risk",
      exchangeHack: "Exchange Hack",
      other: "Other"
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
        duration: `${duration / (24 * 60 * 60)} dias`
      },
      async () => {
        console.log("Executing blockchain policy creation");
        const policy = await createBlockchainPolicy(amount, riskType, duration);
        if (policy) {
          setCoverageAmount("");
          toast({
            title: isDemoMode ? "Seguro blockchain adquirido (Demo)" : "Seguro blockchain adquirido",
            description: `Você adquiriu uma cobertura de $${amount.toFixed(2)} contra ${riskTypeLabels[riskType]}.`,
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
    isLoading: confirmation.isLoading,
    premiumDetails,
    handlePurchase,
    isDemoMode,
    currentBalance: balance,
    confirmation
  };
};
