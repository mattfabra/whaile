/** Jupiter quotes use base units; Token-2022 market USD prices use scaled UI units. */
export function xstockQuoteUnitPrice(row: unknown): number {
  if (!row || typeof row !== 'object') return 0;
  const data = row as { usdPrice?: unknown; scaledUiConfig?: { usdPricePrescaled?: unknown } };
  const value = Number(data.scaledUiConfig ? data.scaledUiConfig.usdPricePrescaled : data.usdPrice);
  // Never guess a multiplier or compare base-unit amounts to scaled market prices.
  return Number.isFinite(value) && value > 0 ? value : 0;
}