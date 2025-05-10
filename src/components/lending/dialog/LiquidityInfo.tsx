
import React from "react";

interface LiquidityInfoProps {
  formattedLiquidity: string;
}

export function LiquidityInfo({ formattedLiquidity }: LiquidityInfoProps) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span>Liquidez do pool:</span>
      <span className="font-medium">{formattedLiquidity}</span>
    </div>
  );
}
