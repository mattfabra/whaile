import type { PortfolioAnalytics } from './portfolioAnalytics';
import type { AppLocale } from '@/lib/i18n/locale';
import { alfredCopy, alfredLocale } from '@/lib/i18n/alfredLocale';

/** Queda ilustrativa usada para mostrar o impacto da concentração. */
export const CONCENTRATION_DROP_PCT = 30;

export interface ConcentrationView {
  asset: string;
  pct: number;
  assetBrl: number | null;
  dropPct: number;
  /** Perda estimada em BRL na carteira se o ativo cair dropPct. */
  dropLossBrl: number | null;
}

/** Determinístico e somente de apresentação: mostra concentração, sem sugerir valor a mover. */
export function buildConcentrationView(a: PortfolioAnalytics | null, dropPct = CONCENTRATION_DROP_PCT): ConcentrationView | null {
  if (!a || !a.complete || a.totalUsd <= 0) return null;
  const { largestAsset, largestPct } = a.concentration;
  if (!largestAsset || largestPct === null || /^(USDC|USDT)$/i.test(largestAsset)) return null;
  const assetBrl = a.totalBrl !== null ? a.totalBrl * largestPct / 100 : null;
  return { asset: largestAsset, pct: largestPct, assetBrl, dropPct, dropLossBrl: assetBrl !== null ? assetBrl * dropPct / 100 : null };
}

/** Simulação do teto escolhido pelo próprio usuário: quanto passa desse teto, em BRL. */
export function excessOverCap(v: ConcentrationView, capPct: number): number | null {
  if (v.assetBrl === null || !Number.isFinite(capPct) || capPct < 0) return null;
  if (v.pct <= capPct) return 0;
  return v.assetBrl * (v.pct - capPct) / v.pct;
}

export type RiskLevel = 'baixo' | 'médio' | 'alto';

export type IdleCashAlternative = {
  symbol: string;
  label: string;
  risk: RiskLevel;
  note: string;
  path?: string;
};

const IDLE_CASH_ALTERNATIVES_PT: IdleCashAlternative[] = [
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

const IDLE_CASH_ALTERNATIVES_EN: IdleCashAlternative[] = [
  { symbol: 'USDY', label: 'USDY (Ondo)', risk: 'baixo', path: '/earn?tab=realyield', note: 'US Treasuries and bank deposits. Redeem anytime, subject to quote and liquidity. Issuer and FX risks' },
  { symbol: 'SPYx', label: 'SPYx · S&P 500', risk: 'médio', note: 'Token backed by the S&P 500 ETF. Sell via Swap, subject to liquidity. Equity and FX volatility' },
  { symbol: 'MSFTx', label: 'MSFTx · Microsoft', risk: 'médio', note: 'Token backed by Microsoft. Sell via Swap, subject to liquidity. Company and FX risk' },
  { symbol: 'AAPLx', label: 'AAPLx · Apple', risk: 'médio', note: 'Token backed by Apple. Sell via Swap, subject to liquidity. Company and FX risk' },
  { symbol: 'NVDAx', label: 'NVDAx · Nvidia', risk: 'alto', note: 'Token backed by Nvidia. Sell via Swap, subject to liquidity. High volatility and FX' },
  { symbol: 'MUx', label: 'MUx · Micron', risk: 'alto', note: 'Token backed by Micron. Sell via Swap, subject to liquidity. Cyclical memory sector and FX' },
  { symbol: 'SNDKx', label: 'SNDKx · SanDisk', risk: 'alto', note: 'Token backed by SanDisk. Sell via Swap, subject to liquidity. Cyclical memory sector and FX' },
  { symbol: 'BTC', label: 'BTC · Bitcoin', risk: 'alto', note: 'Bitcoin represented on Solana. Sell via Swap, subject to liquidity. No bond backing; high volatility' },
  { symbol: 'SOL', label: 'SOL · Solana', risk: 'alto', note: 'Solana network token. Sell via Swap, subject to liquidity. No bond backing; high volatility' },
];

/** Alternativas disponíveis na Whaile para o caixa parado, sem retorno prometido. */
export const IDLE_CASH_ALTERNATIVES = IDLE_CASH_ALTERNATIVES_PT;

export function idleCashAlternatives(locale: AppLocale = alfredLocale()): IdleCashAlternative[] {
  return locale === 'en' ? IDLE_CASH_ALTERNATIVES_EN : IDLE_CASH_ALTERNATIVES_PT;
}

export function riskLabel(risk: RiskLevel, locale: AppLocale = alfredLocale()): string {
  if (locale === 'en') {
    return risk === 'baixo' ? 'low' : risk === 'médio' ? 'medium' : 'high';
  }
  return risk;
}

export function idleCashDisclaimer(locale: AppLocale = alfredLocale()): string {
  return alfredCopy(
    'Opções para comparar. Não é recomendação de investimento; retorno não é garantido.',
    'Options to compare. Not investment advice; returns are not guaranteed.',
    locale,
  );
}
