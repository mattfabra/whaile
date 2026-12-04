"use client";
import NumberFlow, { type Value } from "@number-flow/react";
import { NumberPuff } from "@/components/ui/number-puff";

type NumberTickerProps = {
  value: Value;
  /** When set, shows a currency symbol; omit for plain decimal (e.g. token amounts). */
  currency?: string;
  decimals?: number;
  className?: string;
  puff?: boolean;
  prefix?: string;
  suffix?: string;
};

export default function NumberTicker({
  value,
  currency,
  decimals = 2,
  className,
  puff = false,
  prefix,
  suffix,
}: NumberTickerProps) {
  const digits = (
    <NumberFlow
      value={value}
      locales="pt-BR"
      format={{ style: "decimal", minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
      className="whitespace-nowrap tabular-nums"
    />
  );
  const currencySymbol = currency
    ? new Intl.NumberFormat("pt-BR", { style: "currency", currency }).formatToParts(0).find((part) => part.type === "currency")?.value || currency
    : null;
  const leading = prefix ?? currencySymbol;
  return (
    <span className={`inline-flex items-baseline gap-1 whitespace-nowrap tabular-nums ${className ?? ""}`}>
      {leading ? <span>{leading}</span> : null}
      {puff && typeof value === "number" ? <NumberPuff value={value}>{digits}</NumberPuff> : digits}
      {suffix ? <span>{suffix}</span> : null}
    </span>
  );
}
