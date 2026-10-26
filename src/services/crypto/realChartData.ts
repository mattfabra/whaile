import type { ChartDataPoint } from '@/hooks/useCryptoPriceChart';

/** Historical samples stay untouched; only an observed spot quote may extend them. */
export function withObservedSpot(
  history: ChartDataPoint[], price: number, timestamp: number,
): ChartDataPoint[] {
  if (!(Number.isFinite(price) && price > 0 && Number.isFinite(timestamp))) return history;
  const latest = history.at(-1);
  if (latest && timestamp <= latest.timestamp) return history;
  const date = new Date(timestamp);
  return [...history, {
    price, timestamp, date: date.toISOString().split('T')[0],
    time: date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  }];
}