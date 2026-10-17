/** Read-only UI prices. Never substitutes symbol prices for an unrelated mint. */
export interface MintPrice {
  price: number;
  change24h?: number;
  updatedAt: number;
}

const prices = new Map<string, MintPrice>();
const attemptedAt = new Map<string, number>();
const pending = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0;
const TTL = 60_000;

export const subscribeMintPrices = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export const getMintPriceVersion = () => version;
export const getMintPrice = (mint: string) => prices.get(mint);

export function parseMintPrices(body: unknown, ids: string[], now = Date.now()): Map<string, MintPrice> {
  const result = new Map<string, MintPrice>();
  if (!body || typeof body !== 'object') return result;
  const object = body as Record<string, any>;
  const data = object.data || object;
  for (const mint of ids) {
    const entry = data[mint];
    const price = Number(entry?.usdPrice ?? entry?.price);
    if (!Number.isFinite(price) || price <= 0) continue;
    const change = Number(entry?.priceChange24h);
    result.set(mint, {
      price,
      ...(entry?.priceChange24h != null && Number.isFinite(change) ? { change24h: change } : {}),
      updatedAt: now,
    });
  }
  return result;
}

export async function ensureMintPrices(mints: string[]): Promise<void> {
  const ids = [...new Set(mints)].filter(mint => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint));
  const waits = ids.flatMap(mint => { const request = pending.get(mint); return request ? [request] : []; });
  const missing = ids.filter(mint => !pending.has(mint) && Date.now() - (attemptedAt.get(mint) || 0) >= TTL);
  for (let offset = 0; offset < missing.length; offset += 50) {
    const batch = missing.slice(offset, offset + 50);
    batch.forEach(mint => attemptedAt.set(mint, Date.now()));
    const request = (async () => {
      try {
        // V3 is Jupiter's current USD API; retain V2 response compatibility.
        let resolved = new Map<string, MintPrice>();
        for (const url of ['https://lite-api.jup.ag/price/v3', 'https://api.jup.ag/price/v2']) {
          try {
            const response = await fetch(`${url}?ids=${encodeURIComponent(batch.join(','))}`, { signal: AbortSignal.timeout(10_000) });
            if (!response.ok) continue;
            resolved = parseMintPrices(await response.json(), batch);
            if (resolved.size) break;
          } catch { /* next provider version, keep last successful prices */ }
        }
        if (resolved.size) {
          resolved.forEach((price, mint) => prices.set(mint, price));
          version += 1;
          listeners.forEach(listener => listener());
        }
      } finally { batch.forEach(mint => pending.delete(mint)); }
    })();
    batch.forEach(mint => pending.set(mint, request));
    waits.push(request);
  }
  await Promise.all(waits);
}