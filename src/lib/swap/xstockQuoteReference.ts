/** Jupiter quote results and Token-2022 market USD prices both use scaled UI units. */
export function xstockQuoteUnitPrice(row: unknown): number {
  if (!row || typeof row !== 'object') return 0;
  const data = row as { usdPrice?: unknown };
  const value = Number(data.usdPrice);
  // Quote output is converted to UI units, so the reference must use the same scale.
  return Number.isFinite(value) && value > 0 ? value : 0;
}