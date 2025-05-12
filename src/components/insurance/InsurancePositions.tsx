
import { useEffect } from "react";
import { EmptyInsuranceState } from "./components/EmptyInsuranceState";
import { InsuranceTable } from "./components/InsuranceTable";
import { useInsurancePositionsActions } from "./hooks/useInsurancePositionsActions";
import { InsurancePosition } from "@/hooks/insurance/types/insuranceTypes";

// Mock data with proper typing for demonstration
const mockPositions: InsurancePosition[] = [
  {
    id: "POL-5432-9876",
    type: "blockchain",
    coverageAmount: 5000,
    premium: 250,
    startDate: "2024-05-01",
    endDate: "2024-11-01",
    status: "active",
    service: "Smart Contract Protection"
  },
  {
    id: "P2P-1234-5678",
    type: "p2p",
    coverageAmount: 3000,
    premium: 90,
    startDate: "2024-04-15",
    endDate: "2025-04-15",
    status: "active",
    apy: 8.5,
    yield: 255
  },
  {
    id: "FULL-9876-5432",
    type: "full",
    coverageAmount: 10000,
    premium: 720,
    startDate: "2024-05-10",
    endDate: "2024-11-10",
    status: "active",
    service: "Full Coverage"
  }
];

export function InsurancePositions() {
  const { 
    positions, 
    setPositions, 
    handleRenew, 
    handleWithdraw 
  } = useInsurancePositionsActions();
  
  // Load positions on component mount
  useEffect(() => {
    // In a real app, we would fetch positions from the blockchain or API
    // For now, we'll use mock data
    setPositions(mockPositions);
  }, [setPositions]);
  
  return (
    <div className="space-y-6">
      {positions.length === 0 ? (
        <EmptyInsuranceState />
      ) : (
        <InsuranceTable
          positions={positions}
          onRenew={handleRenew}
          onWithdraw={handleWithdraw}
        />
      )}
    </div>
  );
}
