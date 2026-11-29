/** Display valuation only. Never used for quoting, transfer amounts or signing. */
export function walletDisplayPrice(mint: string, symbol: string, prices: Array<{ mint?: string; symbol: string; price: number }>, productPrice?: number | null): number | null {
  const valid = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
  const direct = prices.find(p => p.mint === mint && valid(p.price))?.price;
  if (valid(direct)) return direct;
  if (valid(productPrice)) return productPrice;
  const legacy = prices.find(p => !p.mint && p.symbol.toUpperCase() === symbol.toUpperCase() && valid(p.price))?.price;
  return valid(legacy) ? legacy : null;
}