
export type InsuranceType = 
  | "smart-contract" 
  | "flight" 
  | "event" 
  | "delivery" 
  | "exchange";

export interface InsuranceTypeOption {
  id: InsuranceType;
  name: string;
  icon: React.ReactNode;
  description: string;
}

export interface PolicyDetails {
  service: string;
  coverage: string;
  premium: string;
  oracleFee: string;
  networkFee: string;
  total: string;
  id: string;
  icon: React.ReactNode;
  startDate: string;
  expirationDate: string;
  walletAddress: string;
}

export interface PremiumCalculation {
  premium: string;
  oracleFee: string;
  networkFee: string;
  total: string;
}
