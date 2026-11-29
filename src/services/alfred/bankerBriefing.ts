import type { PortfolioAnalytics } from './portfolioAnalytics';

export interface BriefLendingPosition { productKey?: string; token: string; principalKnown?: boolean; principal: number; earningsAmount: number; daysActive?: number | null }
const brl = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Factual observations only. No implied forecasts, missing values or trade preparation. */
export function bankerObservations(analytics: PortfolioAnalytics | null, positions: BriefLendingPosition[], usdBrl: number | null): string[] {
  if (!analytics?.complete) return [];
  const result: string[] = [];
  if (analytics.idleCash.valueBrl != null && analytics.idleCash.valueBrl > 50) result.push(`Caixa disponível: ${brl(analytics.idleCash.valueBrl)} em stablecoins. Podemos comparar cenários de rendimento, riscos e liquidez.`);
  const concentration = analytics.concentration;
  if (concentration.level === 'high' && concentration.largestAsset && concentration.largestPct != null) result.push(`${concentration.largestAsset} representa ${concentration.largestPct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% da carteira. Essa concentração aumenta a dependência de um único ativo.`);
  for (const p of positions) {
    if (p.productKey !== 'jupiter-earn-usdc-main' || !p.principalKnown || !Number.isFinite(p.earningsAmount) || p.earningsAmount <= 0) continue;
    result.push(`Jupiter Lend: ${p.earningsAmount.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} USDC de rendimento acumulado${usdBrl && usdBrl > 0 ? ` (${brl(p.earningsAmount * usdBrl)} pelo câmbio atual)` : ''}${p.daysActive != null ? ` em ${p.daysActive} dias` : ''}.`);
  }
  return result;
}