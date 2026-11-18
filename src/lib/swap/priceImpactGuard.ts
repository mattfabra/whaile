/**
 * Swap price-impact guard (presentation/confirmation safety only).
 * Jupiter returns `priceImpactPct` as a fraction (0.0123 = 1.23%).
 * We also compare market value in vs. out, because low-liquidity pools can
 * deliver far less than the input even when the reported impact looks small.
 */
export const PRICE_IMPACT_WARN_PCT = 3;
export const PRICE_IMPACT_BLOCK_PCT = 10;

export type PriceImpactLevel = "ok" | "warning" | "blocked";

export interface PriceImpactAssessment {
  level: PriceImpactLevel;
  /** Jupiter reported impact, in percent (0-100). */
  impactPct: number;
  /** Value lost vs. market prices, in percent, when both prices are known. */
  valueLossPct: number | null;
  /** Worst of the two signals, in percent. */
  worstPct: number;
}

export function jupiterImpactToPercent(fraction: number | null | undefined): number {
  const n = Number(fraction);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(n * 100, 100);
}

export function assessPriceImpact(params: {
  priceImpactFraction?: number | null;
  inputAmount?: number;
  outputAmount?: number;
  inputPriceUsd?: number;
  outputPriceUsd?: number;
}): PriceImpactAssessment {
  const impactPct = jupiterImpactToPercent(params.priceImpactFraction);
  let valueLossPct: number | null = null;
  const inUsd = (params.inputAmount ?? 0) * (params.inputPriceUsd ?? 0);
  const outUsd = (params.outputAmount ?? 0) * (params.outputPriceUsd ?? 0);
  if (Number.isFinite(inUsd) && Number.isFinite(outUsd) && inUsd > 0 && outUsd > 0) {
    valueLossPct = Math.max(0, Math.min(100, (1 - outUsd / inUsd) * 100));
  }
  const worstPct = Math.max(impactPct, valueLossPct ?? 0);
  const level: PriceImpactLevel =
    worstPct > PRICE_IMPACT_BLOCK_PCT ? "blocked" : worstPct > PRICE_IMPACT_WARN_PCT ? "warning" : "ok";
  return { level, impactPct, valueLossPct, worstPct };
}

export function formatImpactPct(pct: number): string {
  return `${pct.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}
