import { useState, useMemo } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useInsurance } from "@/hooks/useInsurance";
import { useToast } from "@/hooks/use-toast";
import { RiskType } from "@/services/insurance/types";
import { supabase } from "@/integrations/supabase/client";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { useCryptoPrice } from "@/services/crypto/priceHooks";

export const useCryptoInsurance = (token: string, onClose: () => void) => {
  const [coverageAmount, setCoverageAmount] = useState<string>("");
  const [riskType, setRiskType] = useState<RiskType>("smartContract");
  const [duration, setDuration] = useState<number>(30); // days
  const [loading, setLoading] = useState(false);
  
  const { balance, assets = [] } = useWallet();
  const { createBlockchainPolicy } = useInsurance();
  const { toast } = useToast();
  const { price: tokenPrice } = useCryptoPrice(token);
  
  // Calculate premium details with useMemo for stability
  const premiumDetails = useMemo(() => {
    const amount = parseFloat(coverageAmount);
    if (isNaN(amount)) return { base: 0, oracle: 0, network: 0, total: 0 };
    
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
      7: 1.0,
      30: 0.8,
      90: 0.6,
      180: 0.5,
      365: 0.4
    };
    
    const riskMultiplier = riskMultipliers[riskType] || 1.0;
    const durationMultiplier = durationMultipliers[duration as keyof typeof durationMultipliers] || 1.0;
    
    const adjustedRate = baseRate * riskMultiplier * durationMultiplier;
    
    const basePremium = amount * adjustedRate;
    const oracleFee = amount * 0.005; // 0.5%
    const networkFee = amount * 0.0025; // 0.25%
    const totalPremium = basePremium + oracleFee + networkFee;
    
    return {
      base: basePremium,
      oracle: oracleFee,
      network: networkFee,
      total: totalPremium
    };
  }, [coverageAmount, riskType, duration]);
  
  // Calculate premium in crypto (not USD)
  const premiumInCrypto = useMemo(() => {
    if (!tokenPrice?.price || premiumDetails.total === 0) return 0;
    return premiumDetails.total / tokenPrice.price;
  }, [premiumDetails.total, tokenPrice]);

  // Calculate available balance of the specific token for premium payment
  const availableTokenForPremium = useMemo(() => {
    if (!Array.isArray(assets) || !token) return 0;
    const tokenAsset = assets.find(asset => asset.symbol.toLowerCase() === token.toLowerCase());
    const tokenAmount = tokenAsset ? tokenAsset.amount : 0;
    return collateralManagementService.getAvailableBalance(token.toUpperCase(), tokenAmount);
  }, [assets, token]);

  // Calculate available balance of the specific token
  const availableTokenBalance = useMemo(() => {
    if (!Array.isArray(assets) || !token) return 0;
    const tokenAsset = assets.find(asset => asset.symbol.toLowerCase() === token.toLowerCase());
    const tokenAmount = tokenAsset ? tokenAsset.amount : 0;
    return collateralManagementService.getAvailableBalance(token.toUpperCase(), tokenAmount);
  }, [assets, token]);

  // Calculate max coverage in USD based on available token balance
  const maxCoverageUSD = useMemo(() => {
    if (!tokenPrice?.price) return 0;
    return availableTokenBalance * tokenPrice.price;
  }, [availableTokenBalance, tokenPrice]);

  // Calculate crypto equivalent of the USD coverage amount
  const cryptoEquivalent = useMemo(() => {
    const amount = parseFloat(coverageAmount || "0");
    if (!tokenPrice?.price || amount === 0) return 0;
    return amount / tokenPrice.price;
  }, [coverageAmount, tokenPrice]);

  // Check if user has enough crypto for the USD amount specified (coverage)
  const hasSufficientCrypto = useMemo(() => {
    return cryptoEquivalent <= availableTokenBalance;
  }, [cryptoEquivalent, availableTokenBalance]);

  // Check if user has enough crypto to pay the premium
  const hasSufficientForPremium = useMemo(() => {
    return premiumInCrypto <= availableTokenForPremium;
  }, [premiumInCrypto, availableTokenForPremium]);
  
  const canPurchase = useMemo(() => {
    const amount = parseFloat(coverageAmount || "0");
    return (
      amount > 0 &&
      premiumDetails.total > 0 &&
      hasSufficientForPremium &&
      hasSufficientCrypto &&
      !loading
    );
  }, [coverageAmount, premiumDetails.total, hasSufficientForPremium, hasSufficientCrypto, loading]);
  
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
  
  const recordInsurancePosition = async (userId: string, policyId: string) => {
    try {
      const { error } = await supabase
        .from('positions')
        .insert({
          user_id: userId,
          position_type: 'insurance',
          asset_symbol: token.toUpperCase(),
          amount: parseFloat(coverageAmount),
          initial_value: premiumDetails.total,
          current_value: premiumDetails.total,
          coverage_amount: parseFloat(coverageAmount),
          premium_paid: premiumDetails.total,
          expiry_date: new Date(Date.now() + duration * 24 * 60 * 60 * 1000).toISOString(),
          metadata: {
            policy_id: policyId,
            risk_type: riskType,
            duration_days: duration,
            token: token.toUpperCase(),
            premium_breakdown: premiumDetails
          }
        });
      
      if (error) {
        console.error('Error recording insurance position:', error);
      }
    } catch (error) {
      console.error('Error recording insurance position:', error);
    }
  };
  
  const recordTransaction = async (userId: string) => {
    try {
      const { error } = await supabase
        .from('transactions')
        .insert({
          user_id: userId,
          transaction_type: 'insurance_contribute',
          from_asset: token.toUpperCase(),
          to_asset: `${token.toUpperCase()}_INSURANCE`,
          from_amount: premiumInCrypto,
          to_amount: parseFloat(coverageAmount),
          status: 'confirmed',
          metadata: {
            risk_type: riskType,
            duration_days: duration,
            premium_breakdown: premiumDetails,
            premium_usd: premiumDetails.total,
            premium_crypto: premiumInCrypto,
            token_price: tokenPrice?.price,
            source: 'crypto_details_insurance'
          }
        });
      
      if (error) {
        console.error('Error recording insurance transaction:', error);
      }
    } catch (error) {
      console.error('Error recording insurance transaction:', error);
    }
  };
  
  const handlePurchase = async () => {
    if (!canPurchase) return;
    
    setLoading(true);
    
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      // Create insurance policy
      const durationInSeconds = duration * 24 * 60 * 60;
      const policy = await createBlockchainPolicy(
        parseFloat(coverageAmount),
        riskType,
        durationInSeconds,
        token,
        tokenPrice?.price || 0
      );
      
      if (policy) {
        // Record position and transaction in Supabase if user is authenticated
        if (user) {
          await recordInsurancePosition(user.id, policy.id);
          await recordTransaction(user.id);
        }
        
        const riskTypeLabels = {
          smartContract: "Smart Contract",
          oracleFailure: "Oracle Failure", 
          privateKeyLoss: "Private Key Loss",
          flightDelay: "Flight Delay"
        };
        
        toast({
          title: "Seguro DeFi adquirido com sucesso!",
          description: `Você adquiriu uma cobertura de ${formatNumber(parseFloat(coverageAmount))} contra ${riskTypeLabels[riskType]} por ${duration} dias.`,
        });
        
        // Clear form and close dialog
        setCoverageAmount("");
        onClose();
        
        // Dispatch event for portfolio updates
        const insuranceEvent = new CustomEvent('insurance-purchased', {
          detail: {
            token: token.toUpperCase(),
            coverageAmount: parseFloat(coverageAmount),
            premium: premiumDetails.total,
            riskType,
            duration,
            timestamp: Date.now()
          }
        });
        window.dispatchEvent(insuranceEvent);
        
      } else {
        toast({
          title: "Erro ao adquirir seguro",
          description: "Não foi possível processar a compra do seguro. Tente novamente.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error purchasing insurance:', error);
      toast({
        title: "Erro ao adquirir seguro",
        description: "Ocorreu um erro durante a compra do seguro. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  
  return {
    coverageAmount,
    setCoverageAmount,
    riskType,
    setRiskType,
    duration,
    setDuration,
    loading,
    currentBalance: availableTokenBalance,
    currentBalanceSymbol: token.toUpperCase(),
    premiumDetails,
    canPurchase,
    handlePurchase,
    formatNumber,
    maxCoverageUSD,
    cryptoEquivalent,
    hasSufficientCrypto,
    hasSufficientForPremium,
    premiumInCrypto,
    tokenPrice: tokenPrice?.price || 0
  };
};