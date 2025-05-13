
import { ReactNode } from "react";

export type InsuranceType = 
  | "smart-contract"
  | "flight"
  | "event" 
  | "delivery"
  | "exchange";

export interface InsuranceTypeOption {
  id: InsuranceType;
  name: string;
  description: string;
  icon: ReactNode;
}

export interface PolicyDetails {
  service: string;
  coverage: string;
  premium: number;
  oracleFee: number;
  networkFee: number;
  total: number;
  id: string;
  icon?: ReactNode;
  startDate: string;
  expirationDate: string;
  walletAddress: string;
}
