
import { InsuranceType } from "./types";

export const calculatePremium = (coverageAmount: string, type: InsuranceType | "") => {
  // Default rates
  let premiumRate = 0.05; // 5%
  let oracleRate = 0.005; // 0.5%
  let networkRate = 0.0025; // 0.25%
  
  if (!coverageAmount || isNaN(Number(coverageAmount)) || Number(coverageAmount) <= 0) {
    return { premium: 0, oracleFee: 0, networkFee: 0, total: 0 };
  }
  
  // Adjust rates based on insurance type
  if (type) {
    switch (type) {
      case "smart-contract":
        premiumRate = 0.08; // 8%
        oracleRate = 0.008; // 0.8%
        networkRate = 0.004; // 0.4%
        break;
      case "flight":
        premiumRate = 0.04; // 4%
        oracleRate = 0.006; // 0.6%
        networkRate = 0.002; // 0.2%
        break;
      case "event":
        // Default rates
        break;
      case "delivery":
        premiumRate = 0.03; // 3%
        oracleRate = 0.004; // 0.4%
        networkRate = 0.0015; // 0.15%
        break;
      case "exchange":
        premiumRate = 0.06; // 6%
        oracleRate = 0.007; // 0.7%
        networkRate = 0.003; // 0.3%
        break;
    }
  }
  
  const coverage = Number(coverageAmount);
  const premium = coverage * premiumRate;
  const oracleFee = coverage * oracleRate;
  const networkFee = coverage * networkRate;
  const total = premium + oracleFee + networkFee;
  
  return {
    premium: parseFloat(premium.toFixed(2)),
    oracleFee: parseFloat(oracleFee.toFixed(2)),
    networkFee: parseFloat(networkFee.toFixed(2)),
    total: parseFloat(total.toFixed(2)),
  };
};
