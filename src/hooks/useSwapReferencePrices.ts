import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { XSTOCKS } from '@/config/xstocks';
import type { CryptoPrice } from '@/services/crypto/types';
import { xstockQuoteUnitPrice } from '@/lib/swap/xstockQuoteReference';

/** Isolated safety references: wallet/chart valuations and transaction amounts stay unchanged. */
export function useSwapReferencePrices(prices: CryptoPrice[], from: string, to: string) {
  const stocks = useMemo(() => XSTOCKS.filter(s => [from, to].some(symbol => symbol.toUpperCase() === s.symbol.toUpperCase())), [from, to]);
  const ids = stocks.map(s => s.mint).sort().join(',');
  const query = useQuery({
    queryKey: ['swap-base-unit-references', ids], enabled: !!ids,
    staleTime: 15_000, refetchInterval: 30_000, retry: false,
    queryFn: async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3_000);
      try {
        const response = await fetch(`https://lite-api.jup.ag/price/v3?ids=${ids}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Referência indisponível');
        const payload = await response.json();
        const data = payload?.data ?? payload;
        return Object.fromEntries(stocks.map(s => [s.mint, xstockQuoteUnitPrice(data?.[s.mint])]));
      } finally { clearTimeout(timer); }
    },
  });
  return useMemo(() => {
    const fresh = !query.isError && Date.now() - query.dataUpdatedAt < 60_000;
    const selected = new Set(stocks.map(s => s.symbol.toUpperCase()));
    const result = prices.filter(p => !selected.has(p.symbol.toUpperCase()));
    for (const stock of stocks) result.push({ symbol: stock.symbol, name: stock.name, mint: stock.mint,
      price: fresh ? query.data?.[stock.mint] ?? 0 : 0, change24h: Number.NaN,
      volume24h: 0, marketCap: 0, lastUpdated: new Date(query.dataUpdatedAt).toISOString() });
    return result;
  }, [prices, stocks, query.data, query.dataUpdatedAt, query.isError]);
}