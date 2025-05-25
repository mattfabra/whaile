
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
  const { policies } = useInsurance();
  const [insuredAssets, setInsuredAssets] = useState<InsuredAsset[]>([]);
  const [totalInsuredValue, setTotalInsuredValue] = useState(0);

  useEffect(() => {
    // Filter active policies and calculate insured amounts
    const activePolicies = policies.filter(policy => policy.active);
    
    const insuredAssetsList: InsuredAsset[] = activePolicies.map(policy => ({
      amount: policy.coverageAmount,
      type: getInsuranceTypeLabel(policy.type),
      policyId: policy.id,
      riskType: policy.riskType
    }));

    const totalValue = insuredAssetsList.reduce((sum, asset) => sum + asset.amount, 0);

    setInsuredAssets(insuredAssetsList);
    setTotalInsuredValue(totalValue);
  }, [policies]);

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
