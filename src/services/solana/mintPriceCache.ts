/**
 * Cotação universal por mint (Jupiter Price API).
 * Usada quando o preço por símbolo não existe ou é 0. Os preços resolvidos
 * entram no useCryptoPrices como entradas por símbolo, então carteira,
 * portfólio e swap passam a exibir valor em BRL/USD para qualquer token.
 * Somente leitura: não participa da execução de operações.
 */
import type { CryptoPrice } from '@/services/crypto/types';
import { resolveToken } from './jupiterTokenCache';

const TTL_MS = 60_000;
/** Jupiter que não responde em 3s: moeda fica como não cotada, sem prender a fila. */
export const PRICE_TIMEOUT_MS = 3_000;
const UNPRICED_RETRY_MS = 30_000;
const entries = new Map<string, { price: number; at: number; symbol: string; name: string; logoURI?: string }>();
const inflight = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;
let snapshot: CryptoPrice[] = [];

const emit = () => {
  version += 1;
  snapshot = Array.from(entries.entries())
    .filter(([, e]) => e.price > 0)
    .map(([mint, e]) => ({
      symbol: e.symbol,
      name: e.name,
      price: e.price,
      change24h: 0,
      volume24h: 0,
      marketCap: 0,
      lastUpdated: new Date(e.at).toISOString(),
      image: e.logoURI,
      mint,
    }) as CryptoPrice);
  listeners.forEach((l) => l());
};

export const subscribeMintPrices = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const getMintPriceVersion = () => version;
export const getMintPriceEntries = () => snapshot;
export const getMintUsdPrice = (mint: string) => entries.get(mint)?.price || 0;

async function fetchPrices(mints: string[]): Promise<Record<string, number>> {
  const ids = mints.join(',');
  const urls = [
    `https://lite-api.jup.ag/price/v3?ids=${ids}`,
    `https://api.jup.ag/price/v2?ids=${ids}`,
  ];
  for (const url of urls) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), PRICE_TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) continue;
      const json = await res.json();
      const data = json?.data ?? json;
      const out: Record<string, number> = {};
      for (const m of mints) {
        const row = data?.[m];
        const p = Number(row?.usdPrice ?? row?.price ?? 0);
        if (Number.isFinite(p) && p > 0) out[m] = p;
      }
      if (Object.keys(out).length) return out;
    } catch {
      /* tempo esgotado ou falha: tenta a próxima */
    } finally {
      clearTimeout(timer);
    }
  }
  return {};
}

/** Pede preços para mints sem cotação recente (em lotes de 50). */
export async function requestMintPrices(mints: string[], symbolHint?: Record<string, string>) {
  const now = Date.now();
  const pending = Array.from(new Set(mints)).filter(
    (m) => m && !inflight.has(m) && !(entries.get(m) && now - entries.get(m)!.at < (entries.get(m)!.price > 0 ? TTL_MS : UNPRICED_RETRY_MS)),
  );
  if (!pending.length) return;
  pending.forEach((m) => inflight.add(m));
  try {
    for (let i = 0; i < pending.length; i += 50) {
      const batch = pending.slice(i, i + 50);
      const prices = await fetchPrices(batch);
      for (const m of batch) {
        const meta = resolveToken(m);
        const symbol = symbolHint?.[m] || meta.symbol;
        entries.set(m, {
          price: prices[m] || 0,
          at: Date.now(),
          symbol,
          name: meta.name !== 'Unknown Token' ? meta.name : symbol,
          logoURI: meta.logoURI,
        });
      }
      emit();
    }
  } finally {
    pending.forEach((m) => inflight.delete(m));
  }
}
