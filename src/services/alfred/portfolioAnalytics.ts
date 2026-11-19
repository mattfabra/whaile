export type AssetClass = 'crypto' | 'rwa' | 'stables' | 'yield';
export interface AnalyticsHolding { id: string; symbol: string; assetClass: AssetClass; valueUsd: number | null }
export interface PortfolioAnalytics {
  version: 1;
  complete: boolean;
  totalUsd: number;
  totalBrl: number | null;
  classes: Array<{ key: AssetClass; valueUsd: number; valueBrl: number | null; pct: number | null }>;
  idleCash: { valueUsd: number; valueBrl: number | null; pct: number | null; annualRateMin: number; annualRateMax: number; potentialAnnualUsdMin: number; potentialAnnualUsdMax: number; potentialAnnualBrlMin: number | null; potentialAnnualBrlMax: number | null; hasIdleCashAlert: boolean };
  concentration: { largestAsset: string | null; largestPct: number | null; hhi: number | null; level: 'high' | 'moderate' | 'balanced' | 'unavailable' };
  fiscalReminder: string;
}
export const FISCAL_REMINDER = 'Informação fiscal: a eventual isenção para alienações de até R$ 35.000/mês (art. 35 da Lei 8.981/95) depende do ativo e do enquadramento. Não se aplica automaticamente a xStocks, rendimentos ou aplicações no exterior (Lei 14.754/2023). Declaração de operações e tributação são obrigações distintas; confira IN 1.888/2019 e as regras DeCripto da IN 2.291/2025 com profissional habilitado. Este diagnóstico não apura impostos nem vendas mensais.';

/** Gross current holdings, not P/L, net wealth or a recommendation. No I/O. */
export function calculatePortfolioAnalytics(holdings: AnalyticsHolding[], usdBrl: number, coverageComplete = true): PortfolioAnalytics {
  const valid = (v: number | null): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const complete = coverageComplete && holdings.every(h => valid(h.valueUsd));
  const totalUsd = holdings.reduce((s, h) => s + (valid(h.valueUsd) ? h.valueUsd : 0), 0);
  const convert = (v: number) => Number.isFinite(usdBrl) && usdBrl > 0 ? v * usdBrl : null;
  const pct = (v: number) => complete && totalUsd > 0 ? v / totalUsd * 100 : null;
  const classes = (['crypto', 'rwa', 'stables', 'yield'] as const).map(key => {
    const valueUsd = holdings.filter(h => h.assetClass === key).reduce((s, h) => s + (valid(h.valueUsd) ? h.valueUsd : 0), 0);
    return { key, valueUsd, valueBrl: convert(valueUsd), pct: pct(valueUsd) };
  });
  const cash = classes.find(c => c.key === 'stables');
  const idleUsd = cash?.valueUsd ?? 0;
  const byAsset = new Map<string, number>();
  holdings.forEach(h => { if (valid(h.valueUsd)) byAsset.set(h.id, (byAsset.get(h.id) ?? 0) + h.valueUsd); });
  const largest = [...byAsset].sort((a, b) => b[1] - a[1])[0];
  const largestPct = largest ? pct(largest[1]) : null;
  const hhi = complete && totalUsd > 0 ? [...byAsset.values()].reduce((s, v) => s + (v / totalUsd * 100) ** 2, 0) : null;
  const idleBrl = convert(idleUsd);
  return {
    version: 1, complete, totalUsd, totalBrl: convert(totalUsd), classes,
    idleCash: { valueUsd: idleUsd, valueBrl: idleBrl, pct: pct(idleUsd), annualRateMin: 4.5, annualRateMax: 5,
      potentialAnnualUsdMin: idleUsd * .045, potentialAnnualUsdMax: idleUsd * .05,
      potentialAnnualBrlMin: convert(idleUsd * .045), potentialAnnualBrlMax: convert(idleUsd * .05), hasIdleCashAlert: idleBrl !== null && idleBrl > 50 },
    concentration: { largestAsset: largest ? holdings.find(h => h.id === largest[0])?.symbol ?? largest[0] : null, largestPct, hhi,
      level: largestPct === null ? 'unavailable' : largestPct > 50 + 1e-10 ? 'high' : largestPct > 30 + 1e-10 ? 'moderate' : 'balanced' },
    fiscalReminder: FISCAL_REMINDER,
  };
}

let current: { wallet: string; analytics: PortfolioAnalytics } | null = null;
const listeners = new Set<() => void>();
export function publishPortfolioAnalytics(wallet: string, analytics: PortfolioAnalytics) {
  if (current?.wallet === wallet && JSON.stringify(current.analytics) === JSON.stringify(analytics)) return;
  current = { wallet, analytics };
  listeners.forEach(listener => listener());
}
export const subscribePortfolioAnalytics = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const readPortfolioAnalytics = (wallet: string | null | undefined) => current?.wallet === wallet ? current.analytics : null;