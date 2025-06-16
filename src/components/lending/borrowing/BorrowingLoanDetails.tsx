
import React from "react";
import { FIXED_LTV_RATIO } from "@/services/crypto/ltvService";

interface BorrowingLoanDetailsProps {
  token: string;
  amount: string;
  apr: number;
  projectedCost: number;
  collateralRatio: number;
  prices: Array<{ symbol: string; price: number }>;
  collateralAsset: string;
  collateralAmount: string;
}

export function BorrowingLoanDetails({
  token,
  amount,
  apr,
  projectedCost,
  collateralRatio,
}: BorrowingLoanDetailsProps) {
  const fixedLtvPercentage = FIXED_LTV_RATIO * 100;
  const minCollateralRatio = (1 / FIXED_LTV_RATIO) * 100;

  return (
    <div className="p-4 bg-muted rounded-md space-y-3">
      <div className="flex justify-between">
        <span className="text-sm">LTV (Loan-to-Value)</span>
        <span className="text-sm font-medium">{fixedLtvPercentage}% (fixo)</span>
      </div>
      {collateralRatio > 0 && (
        <div className="flex justify-between">
          <span className="text-sm">Razão de colateral</span>
          <span className="text-sm font-medium">
            {collateralRatio.toFixed(2)}% 
            {collateralRatio < minCollateralRatio ? " ❌" : " ✅"}
          </span>
        </div>
      )}
      <div className="flex justify-between">
        <span className="text-sm">APR</span>
        <span className="text-sm font-medium">{apr}%</span>
      </div>
      <div className="flex justify-between">
        <span className="text-sm">Custo projetado (1 ano)</span>
        <span className="text-sm font-medium">
          +{projectedCost.toLocaleString()} {token}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-sm">Total a pagar após 1 ano</span>
        <span className="text-sm font-medium">
          {(parseFloat(amount) || 0 + projectedCost).toLocaleString()} {token}
        </span>
      </div>
    </div>
  );
}
