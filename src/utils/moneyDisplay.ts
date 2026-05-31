/**
 * Unified money display helper for Whaile.
 * Brazilian-first: BRL is the primary reference for volatile tokens.
 * Stablecoins (USDC/USDT) keep USD primary with BRL as secondary.
 */

export type MoneyDisplay = { primary: string; secondary?: string };

const STABLECOINS = new Set(['USDC', 'USDT', 'DAI', 'PYUSD', 'USDE']);

export const isStablecoin = (symbol?: string): boolean =>
  !!symbol && STABLECOINS.has(symbol.toUpperCase());

export const fmtUSD = (v: number): string =>
  `$${(v || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const fmtBRL = (v: number): string =>
  `R$ ${(v || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

/**
 * Build a primary/secondary money display pair.
 * @param usdValue The base USD value (always required).
 * @param opts.symbol Token symbol — used to detect stablecoins.
 * @param opts.rate Current USD→BRL rate (from useUsdBrlRate). If null, USD only.
 */
export function formatMoneyDisplay(
  usdValue: number,
  opts: { symbol?: string; rate: number | null }
): MoneyDisplay {
  const { symbol, rate } = opts;
  const stable = isStablecoin(symbol);

  if (!rate || rate <= 0) {
    return { primary: fmtUSD(usdValue) };
  }

  const brl = usdValue * rate;

  if (stable) {
    return { primary: fmtUSD(usdValue), secondary: `≈ ${fmtBRL(brl)}` };
  }

  return { primary: fmtBRL(brl), secondary: fmtUSD(usdValue) };
}
