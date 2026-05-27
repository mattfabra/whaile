/**
 * RPC Cache + Retry — reduz pressão no Helius.
 *
 * - In-flight dedupe: chamadas idênticas em paralelo compartilham 1 Promise.
 * - TTL cache (default 15s): resultado fica disponível para próximas chamadas
 *   sem ir à rede.
 * - Retry com backoff em 429 / rate-limit / 5xx.
 *
 * Usar SEMPRE através da Connection singleton (`getSolanaConnection`).
 */
import { PublicKey } from '@solana/web3.js';
import { getSolanaConnection } from './rpc';

type Entry<T> = { value: T; expiresAt: number };

const cache = new Map<string, Entry<any>>();
const inflight = new Map<string, Promise<any>>();

function isRateLimitErr(e: any): boolean {
  const msg = String(e?.message || e || '').toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('too many requests') ||
    msg.includes('rate') ||
    msg.includes('503') ||
    msg.includes('502')
  );
}

export async function withRpcRetry<T>(
  fn: () => Promise<T>,
  opts: { retries?: number; baseDelayMs?: number; label?: string } = {},
): Promise<T> {
  const { retries = 3, baseDelayMs = 800, label = 'rpc' } = opts;
  let lastErr: any;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      if (i === retries || !isRateLimitErr(e)) throw e;
      const delay = baseDelayMs * Math.pow(2, i) + Math.random() * 200;
      console.warn(`[rpcCache] ${label} rate-limited, retry ${i + 1}/${retries} em ${Math.round(delay)}ms`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

/** Cached + deduped `getParsedTokenAccountsByOwner` por (owner,mint). */
export async function getTokenAccountsByOwnerCached(
  owner: string,
  mint: string,
  ttlMs = 15_000,
): Promise<number> {
  const key = `tba:${owner}:${mint}`;
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && hit.expiresAt > now) return hit.value as number;
  const existing = inflight.get(key);
  if (existing) return existing as Promise<number>;

  const p = (async () => {
    try {
      const total = await withRpcRetry(
        async () => {
          const conn = getSolanaConnection();
          const res = await conn.getParsedTokenAccountsByOwner(new PublicKey(owner), {
            mint: new PublicKey(mint),
          });
          let sum = 0;
          for (const acc of res.value) {
            const ui = acc.account.data?.parsed?.info?.tokenAmount?.uiAmount;
            if (typeof ui === 'number') sum += ui;
          }
          return sum;
        },
        { label: `tokenAccounts ${mint.slice(0, 8)}` },
      );
      cache.set(key, { value: total, expiresAt: Date.now() + ttlMs });
      return total;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, p);
  return p;
}

/** Invalida cache pós-operação para forçar re-leitura no próximo refresh. */
export function invalidateTokenAccountCache(owner: string, mint?: string): void {
  if (!owner) return;
  if (mint) {
    cache.delete(`tba:${owner}:${mint}`);
  } else {
    for (const k of cache.keys()) if (k.startsWith(`tba:${owner}:`)) cache.delete(k);
  }
}
