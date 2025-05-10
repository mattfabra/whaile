
import React from "react";

interface ProjectedEarningsProps {
  projectedEarnings: {
    daily: number;
    weekly: number;
    monthly: number;
    yearly: number;
  };
  token: string;
  formatNumber: (value: number) => string;
  totalAfterYear: number;
}

export function ProjectedEarnings({
  projectedEarnings,
  token,
  formatNumber,
  totalAfterYear
}: ProjectedEarningsProps) {
  return (
    <div className="p-4 bg-muted rounded-md space-y-3">
      <div className="flex justify-between">
        <span className="text-sm">APY</span>
        <span className="text-sm font-medium">{projectedEarnings.yearly > 0 ? `${(projectedEarnings.yearly * 100 / (totalAfterYear - projectedEarnings.yearly)).toFixed(2)}%` : "0%"}</span>
      </div>
      
      <div className="space-y-2">
        <p className="text-sm font-medium">Rendimento projetado:</p>
        
        <div className="grid grid-cols-2 gap-2">
          <div className="text-xs space-y-1">
            <div className="flex justify-between">
              <span>Diário:</span>
              <span className="font-medium">
                +{formatNumber(projectedEarnings.daily)} {token}
              </span>
            </div>
            <div className="flex justify-between">
              <span>7 dias:</span>
              <span className="font-medium">
                +{formatNumber(projectedEarnings.weekly)} {token}
              </span>
            </div>
          </div>
          
          <div className="text-xs space-y-1">
            <div className="flex justify-between">
              <span>30 dias:</span>
              <span className="font-medium">
                +{formatNumber(projectedEarnings.monthly)} {token}
              </span>
            </div>
            <div className="flex justify-between">
              <span>1 ano:</span>
              <span className="font-medium">
                +{formatNumber(projectedEarnings.yearly)} {token}
              </span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="pt-2 border-t border-border">
        <div className="flex justify-between">
          <span className="text-sm">Total após 1 ano</span>
          <span className="text-sm font-medium">
            {formatNumber(totalAfterYear)} {token}
          </span>
        </div>
      </div>
    </div>
  );
}
