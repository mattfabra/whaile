
import React from "react";
import { useLanguage } from "@/contexts/LanguageContext";

interface LiquidityInfoProps {
  formattedLiquidity: string;
}

export function LiquidityInfo({ formattedLiquidity }: LiquidityInfoProps) {
  const { t } = useLanguage();
  return (
    <div className="flex items-center justify-between text-sm">
      <span>{t("lending.poolLiquidity")}</span>
      <span className="font-medium">{formattedLiquidity}</span>
    </div>
  );
}
