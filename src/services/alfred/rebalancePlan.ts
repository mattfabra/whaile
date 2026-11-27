import type { PortfolioAnalytics } from './portfolioAnalytics';

/** Teto ilustrativo por ativo usado no card de rebalanceamento. */
export const REBALANCE_TARGET_PCT = 30;

export interface RebalancePlan {
  asset: string;
  beforePct: number; afterPct: number;
  cashBeforePct: number; cashAfterPct: number;
  moveUsd: number; moveBrl: number | null;
}

/** Determinístico e somente de apresentação: nunca executa nem prepara transação. */
export function buildRebalancePlan(a: PortfolioAnalytics | null, targetPct = REBALANCE_TARGET_PCT): RebalancePlan | null {
  if (!a || !a.complete || a.totalUsd <= 0) return null;
  const { largestAsset, largestPct } = a.concentration;
  if (!largestAsset || largestPct === null || largestPct <= targetPct + 1e-10) return null;
  if (/^(USDC|USDT)$/i.test(largestAsset)) return null;
  const movePct = largestPct - targetPct;
  const moveUsd = a.totalUsd * movePct / 100;
  const cashBeforePct = a.classes.find(c => c.key === 'stables')?.pct ?? 0;
  const rate = a.totalBrl !== null ? a.totalBrl / a.totalUsd : null;
  return { asset: largestAsset, beforePct: largestPct, afterPct: targetPct, cashBeforePct, cashAfterPct: cashBeforePct + movePct, moveUsd, moveBrl: rate !== null ? moveUsd * rate : null };
}

export type RiskLevel = 'baixo' | 'médio' | 'alto';
/** Alternativas disponíveis na Whaile para o caixa parado, sem retorno prometido. */
export const IDLE_CASH_ALTERNATIVES: Array<{ symbol: string; label: string; risk: RiskLevel; note: string }> = [
  { symbol: 'USDY', label: 'USDY · Dólar rendendo', risk: 'baixo', note: 'Rendimento atrelado a títulos americanos' },
  { symbol: 'SPYx', label: 'SPYx · S&P 500', risk: 'médio', note: 'Cesta das 500 maiores empresas dos EUA' },
  { symbol: 'MSFTx', label: 'MSFTx · Microsoft', risk: 'médio', note: 'Ação individual, oscila mais que índice' },
  { symbol: 'AAPLx', label: 'AAPLx · Apple', risk: 'médio', note: 'Ação individual, oscila mais que índice' },
  { symbol: 'NVDAx', label: 'NVDAx · Nvidia', risk: 'alto', note: 'Ação de crescimento, alta volatilidade' },
  { symbol: 'MUx', label: 'MUx · Micron', risk: 'alto', note: 'Setor de memória, ciclo volátil' },
  { symbol: 'SNDKx', label: 'SNDKx · SanDisk', risk: 'alto', note: 'Setor de memória, ciclo volátil' },
  { symbol: 'BTC', label: 'BTC · Bitcoin', risk: 'alto', note: 'Cripto mais líquida, quedas fortes possíveis' },
  { symbol: 'SOL', label: 'SOL · Solana', risk: 'alto', note: 'Cripto de rede, volatilidade elevada' },
];
