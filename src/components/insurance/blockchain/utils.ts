
import { InsuranceType, PremiumCalculation } from './types';

export const calculatePremium = (coverageAmount: string, type: InsuranceType | ""): PremiumCalculation => {
  if (!coverageAmount || isNaN(Number(coverageAmount)) || !type) {
    return { 
      premium: "0.00", 
      oracleFee: "5.00", 
      networkFee: "2.50", 
      total: "0.00" 
    };
  }
  
  const amount = Number(coverageAmount);
  const premium = amount * 0.05; // Base premium is 5%
  const oracleFee = 5; // Fixed $5 oracle fee
  const networkFee = 2.5; // Fixed $2.50 network fee
  const total = premium + oracleFee + networkFee;
  
  return {
    premium: premium.toFixed(2),
    oracleFee: oracleFee.toFixed(2),
    networkFee: networkFee.toFixed(2),
    total: total.toFixed(2)
  };
};
