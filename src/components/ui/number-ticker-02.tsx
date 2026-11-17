"use client";
import NumberFlow, { type Value } from "@number-flow/react";
import { NumberPuff } from "@/components/ui/number-puff";

type NumberTickerProps = {
  value: Value;
  currency?: string;
  decimals?: number;
  className?: string;
  puff?: boolean;
};

export default function NumberTicker({ value, currency = "BRL", decimals = 2, className, puff = false }: NumberTickerProps) {
  const digits = <NumberFlow
    value={value}
    locales="pt-BR"
    format={{ style: "decimal", minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
    className="whitespace-nowrap tabular-nums"
  />;
  const symbol = new Intl.NumberFormat("pt-BR", { style: "currency", currency }).formatToParts(0).find(part => part.type === "currency")?.value || currency;
  return (
    <span className={`inline-flex items-baseline gap-1 whitespace-nowrap tabular-nums ${className ?? ""}`}>
      <span>{symbol}</span>
      {puff && typeof value === "number" ? <NumberPuff value={value}>{digits}</NumberPuff> : digits}
    </span>
  );
}
