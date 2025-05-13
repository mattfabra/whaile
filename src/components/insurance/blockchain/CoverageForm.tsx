
import React from 'react';
import { Input } from "@/components/ui/input";
import { InsuranceType, PremiumCalculation } from './types';

interface CoverageFormProps {
  coverage: string;
  onCoverageChange: (value: string) => void;
  premiumDetails: PremiumCalculation;
}

export const CoverageForm: React.FC<CoverageFormProps> = ({ 
  coverage, 
  onCoverageChange,
  premiumDetails 
}) => {
  const { premium, oracleFee, networkFee, total } = premiumDetails;
  
  return (
    <div className="space-y-4">
      {/* Coverage Amount */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Valor que deseja proteger (USD)</label>
        <Input 
          type="number" 
          placeholder="Digite o valor que deseja proteger"
          value={coverage}
          onChange={(e) => onCoverageChange(e.target.value)}
        />
      </div>

      {/* Costs breakdown */}
      <div className="bg-muted p-4 rounded-lg space-y-2">
        <div className="flex justify-between">
          <span className="text-sm text-muted-foreground">Base Premium (5%)</span>
          <span className="font-medium">${premium}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-sm text-muted-foreground">Oracle Fee (Fixo)</span>
          <span className="font-medium">${oracleFee}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-sm text-muted-foreground">Network Fee (Fixo)</span>
          <span className="font-medium">${networkFee}</span>
        </div>
        <div className="border-t pt-2 mt-2">
          <div className="flex justify-between">
            <span className="font-medium">Total</span>
            <span className="font-medium">${total}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
