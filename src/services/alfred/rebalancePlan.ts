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
export const IDLE_CASH_ALTERNATIVES: Array<{ symbol: string; label: string; risk: RiskLevel; note: string; path?: string }> = [
  { symbol: 'USDY', label: 'USDY (Ondo)', risk: 'baixo', path: '/earn?tab=realyield', note: 'Títulos do Tesouro dos EUA e depósitos bancários. Resgate a qualquer momento, sujeito à cotação e liquidez. Riscos de emissor e câmbio' },
  { symbol: 'SPYx', label: 'SPYx · S&P 500', risk: 'médio', note: 'Token lastreado no ETF S&P 500. Venda via Swap, conforme liquidez. Oscilação de bolsa e câmbio' },
  { symbol: 'MSFTx', label: 'MSFTx · Microsoft', risk: 'médio', note: 'Token lastreado em Microsoft. Venda via Swap, conforme liquidez. Risco da empresa e câmbio' },
  { symbol: 'AAPLx', label: 'AAPLx · Apple', risk: 'médio', note: 'Token lastreado em Apple. Venda via Swap, conforme liquidez. Risco da empresa e câmbio' },
  { symbol: 'NVDAx', label: 'NVDAx · Nvidia', risk: 'alto', note: 'Token lastreado em Nvidia. Venda via Swap, conforme liquidez. Oscilação elevada e câmbio' },
  { symbol: 'MUx', label: 'MUx · Micron', risk: 'alto', note: 'Token lastreado em Micron. Venda via Swap, conforme liquidez. Setor de memória cíclico e câmbio' },
  { symbol: 'SNDKx', label: 'SNDKx · SanDisk', risk: 'alto', note: 'Token lastreado em SanDisk. Venda via Swap, conforme liquidez. Setor de memória cíclico e câmbio' },
  { symbol: 'BTC', label: 'BTC · Bitcoin', risk: 'alto', note: 'Bitcoin representado na Solana. Venda via Swap, conforme liquidez. Sem lastro em títulos; oscilação elevada' },
  { symbol: 'SOL', label: 'SOL · Solana', risk: 'alto', note: 'Moeda da rede Solana. Venda via Swap, conforme liquidez. Sem lastro em títulos; oscilação elevada' },
];
