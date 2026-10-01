"use client";
import NumberFlow, { type Value } from "@number-flow/react";

type NumberTickerProps = {
  value: Value;
  currency?: string;
  decimals?: number;
  className?: string;
};

export default function NumberTicker({ value, currency = "BRL", decimals = 2, className }: NumberTickerProps) {
  return (
    <div className="inline-flex items-center gap-3">
      <NumberFlow
        value={value}
        locales="pt-BR"
        format={{ style: "currency", currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
        className={`whitespace-nowrap tabular-nums ${className ?? ""}`}
      />
    </div>
  );
}
