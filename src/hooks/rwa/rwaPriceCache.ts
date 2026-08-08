/**
 * rwaPriceCache — Cache leve para taxas de conversão dos tokens de yield
 * (USDY, syrupUSDC) para USDC. Usado para calcular RENDIMENTO REAL das
 * posições de Renda Real: `onchainQty * rate - dbPrincipal`.
 *
 * A cotação vem do jupiterService (1 token USDC) e é cacheada por 60s
 * para não estourar a API a cada refresh das telas.
 */
import { jupiterService } from '@/services/solana/jupiterService';

type CacheEntry = { rate: number; ts: number };
const TTL_MS = 60_000;
const STORAGE_KEY = 'whaile:rwa-rates:v1';
const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<number>>();

try {
  const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
  const stored = raw ? JSON.parse(raw) as Record<string, CacheEntry> : {};
  for (const [symbol, entry] of Object.entries(stored)) {
    if (Number.isFinite(entry?.rate) && entry.rate > 0) cache.set(symbol, entry);
  }
} catch {
  // Cache persistente é apenas fallback; uma falha aqui não bloqueia preços.
}

const persist = () => {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(cache)));
  } catch {
    // Sem armazenamento, o cache em memória continua funcionando.
  }
};

async function fetchRate(fromSymbol: string): Promise<number> {
  try {
    // Cotação de 1 unidade USDC (Jupiter aceita quantidade humana).
    let quote = await jupiterService.getQuote(fromSymbol, 'USDC', 1, 100, {
      restrictIntermediateTokens: true,
      maxAccounts: 32,
    });
    // Tokens RWA têm liquidez mais fina. Se a rota restrita não existir,
    // repete sem filtros antes de considerar a cotação indisponível.
    if (!quote?.outputAmount) {
      quote = await jupiterService.getQuote(fromSymbol, 'USDC', 1, 200);
    }
    const out = Number(quote?.outputAmount || 0);
    if (out > 0) return out;
  } catch (e) {
    console.warn(`[rwaPriceCache] fetch ${fromSymbol}→USDC falhou:`, (e as any)?.message);
  }
  const stale = cache.get(fromSymbol)?.rate;
  if (stale && stale > 0) return stale;
  throw new Error(`Cotação ${fromSymbol}→USDC indisponível`);
}

export type RwaPricedSymbol = 'USDY' | 'SYRUPUSDC' | 'PAXG';

export async function getRwaTokenUsdRate(fromSymbol: RwaPricedSymbol): Promise<number> {
  const key = fromSymbol;
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.ts < TTL_MS) return hit.rate;
  const pending = inflight.get(key);
  if (pending) return pending;
  const p = fetchRate(fromSymbol).then((rate) => {
    cache.set(key, { rate, ts: Date.now() });
    persist();
    inflight.delete(key);
    return rate;
  }).catch((error) => {
    inflight.delete(key);
    throw error;
  });
  inflight.set(key, p);
  return p;
}

/** Retorna a taxa em cache sem disparar rede. Undefined se não houver. */
export function peekRwaTokenUsdRate(fromSymbol: RwaPricedSymbol): number | undefined {
  return cache.get(fromSymbol)?.rate;
}
