
import React from "react";
import { useLanguage } from "@/contexts/LanguageContext";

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
  const { t } = useLanguage();
  return (
    <div className="p-4 bg-muted rounded-md space-y-3">
      <div className="flex justify-between">
        <span className="text-sm">APY</span>
        <span className="text-sm font-medium">{projectedEarnings.yearly > 0 ? `${(projectedEarnings.yearly * 100 / (totalAfterYear - projectedEarnings.yearly)).toFixed(2)}%` : "0%"}</span>
      </div>
      
      <div className="space-y-2">
        <p className="text-sm font-medium">{t("lending.projectedEarnings")}</p>
        
        <div className="grid grid-cols-2 gap-2">
          <div className="text-xs space-y-1">
            <div className="flex justify-between">
              <span>{t("lending.dailyColon")}</span>
              <span className="font-medium">
                +{formatNumber(projectedEarnings.daily)} {token}
              </span>
            </div>
            <div className="flex justify-between">
              <span>{t("lending.days7")}</span>
              <span className="font-medium">
                +{formatNumber(projectedEarnings.weekly)} {token}
              </span>
            </div>
          </div>
          
          <div className="text-xs space-y-1">
            <div className="flex justify-between">
              <span>{t("lending.days30")}</span>
              <span className="font-medium">
                +{formatNumber(projectedEarnings.monthly)} {token}
              </span>
            </div>
            <div className="flex justify-between">
              <span>{t("lending.year1Colon")}</span>
              <span className="font-medium">
                +{formatNumber(projectedEarnings.yearly)} {token}
              </span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="pt-2 border-t border-border">
        <div className="flex justify-between">
          <span className="text-sm">{t("lending.totalAfter1Year")}</span>
          <span className="text-sm font-medium">
            {formatNumber(totalAfterYear)} {token}
          </span>
        </div>
      </div>
    </div>
  );
}
