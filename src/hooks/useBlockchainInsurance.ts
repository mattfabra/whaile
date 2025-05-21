
import { useState } from "react";
import { RiskType } from "@/services/insurance/types";
import { useInsurance } from "@/hooks/useInsurance";
import { toast } from "@/components/ui/use-toast";

export const useBlockchainInsurance = () => {
  const { createBlockchainPolicy, isDemoMode } = useInsurance();
  
  const [coverageAmount, setCoverageAmount] = useState<string>("");
  const [riskType, setRiskType] = useState<RiskType>("smartContract");
  const [duration, setDuration] = useState<number>(30 * 24 * 60 * 60); // 30 days in seconds
  const [isLoading, setIsLoading] = useState(false);
  
  const calculatePremium = () => {
    const amount = parseFloat(coverageAmount);
    if (isNaN(amount)) return { base: 0, oracle: 0, network: 0, total: 0 };
    
    const basePremium = amount * 0.05; // 5%
    const oracleFee = amount * 0.005; // 0.5%
    const networkFee = amount * 0.0025; // 0.25%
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
    if (isNaN(amount) || amount <= 0) return;
    
    setIsLoading(true);
    try {
      const policy = await createBlockchainPolicy(amount, riskType, duration);
      if (policy) {
        setCoverageAmount("");
        toast({
          title: isDemoMode ? "Seguro blockchain adquirido (Demo)" : "Seguro blockchain adquirido",
          description: `Você adquiriu uma cobertura de $${amount.toFixed(2)} contra ${riskType}.`,
        });
      }
    } catch (error) {
      toast({
        title: "Erro ao adquirir seguro",
        description: "Ocorreu um erro ao processar sua solicitação.",
        variant: "destructive",
      });
      console.error("Purchase error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    coverageAmount,
    setCoverageAmount,
    riskType,
    setRiskType,
    duration,
    setDuration,
    isLoading,
    premiumDetails,
    handlePurchase,
    isDemoMode
  };
};
