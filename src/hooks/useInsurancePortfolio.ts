
import { useState, useEffect } from "react";
import { useInsurance } from "@/contexts/insurance/InsuranceProvider";
import { InsurancePolicy } from "@/services/insurance/types";

interface InsuredAsset {
  amount: number;
  type: string;
  policyId: string;
  riskType: string;
}

export const useInsurancePortfolio = () => {
  const { policies, contributions } = useInsurance();
  const [insuredAssets, setInsuredAssets] = useState<InsuredAsset[]>([]);
  const [totalInsuredValue, setTotalInsuredValue] = useState(0);

  useEffect(() => {
    // Filter active policies and calculate insured amounts
    const activePolicies = policies.filter(policy => policy.active);
    
    // Convert policies to insured assets
    const policyAssets: InsuredAsset[] = activePolicies.map(policy => ({
      amount: policy.coverageAmount,
      type: getInsuranceTypeLabel(policy.type),
      policyId: policy.id,
      riskType: policy.riskType
    }));

    // Convert P2P contributions to insured assets (they provide coverage too)
    const contributionAssets: InsuredAsset[] = contributions.map(contribution => ({
      amount: contribution.amount,
      type: 'P2P Insurance Contribution',
      policyId: contribution.id,
      riskType: 'p2pContribution' // New risk type for contributions
    }));

    // Combine both types of insured assets
    const allInsuredAssets = [...policyAssets, ...contributionAssets];
    const totalValue = allInsuredAssets.reduce((sum, asset) => sum + asset.amount, 0);

    console.log('Insurance Portfolio Update:', {
      activePolicies: activePolicies.length,
      contributions: contributions.length,
      totalInsuredAssets: allInsuredAssets.length,
      totalValue
    });

    setInsuredAssets(allInsuredAssets);
    setTotalInsuredValue(totalValue);
  }, [policies, contributions]);

  const getInsuranceTypeLabel = (type: string): string => {
    switch (type) {
      case 'blockchain':
        return 'Blockchain Insurance';
      case 'p2p':
        return 'P2P Insurance';
      case 'fullCoverage':
        return 'Full Coverage Pack';
      default:
        return 'Insurance';
    }
  };

  const getRiskTypeLabel = (riskType: string): string => {
    const riskLabels: Record<string, string> = {
      smartContract: 'Smart Contract',
      oracleFailure: 'Oracle Failure',
      liquidationRisk: 'Liquidation Risk',
      exchangeHack: 'Exchange Hack',
      p2pContribution: 'Contribuição P2P',
      other: 'Múltiplos Riscos'
    };
    return riskLabels[riskType] || riskType;
  };

  return {
    insuredAssets,
    totalInsuredValue,
    hasActiveInsurance: insuredAssets.length > 0,
    getRiskTypeLabel
  };
};
