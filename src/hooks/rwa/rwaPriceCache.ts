/**
 * rwaPriceCache — Cache leve para taxas de conversão dos tokens de yield
 * (USDY, syrupUSDC) para USDC. Usado para calcular RENDIMENTO REAL das
 * posições de Renda Real: `onchainQty * rate - dbPrincipal`.
 *
 * A cotação vem do jupiterService (1 token → USDC) e é cacheada por 60s
 * para não estourar a API a cada refresh das telas.
 */
import { jupiterService } from '@/services/solana/jupiterService';

type CacheEntry = { rate: number; ts: number };
const TTL_MS = 60_000;
const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<number>>();

async function fetchRate(fromSymbol: string): Promise<number> {
  try {
    // Cotação de 1 unidade → USDC (Jupiter aceita quantidade humana).
    const quote = await jupiterService.getQuote(fromSymbol, 'USDC', 1, 100, {
      restrictIntermediateTokens: true,
      maxAccounts: 32,
    });
    const out = Number(quote?.outputAmount || 0);
    if (out > 0) return out;
  } catch (e) {
    console.warn(`[rwaPriceCache] fetch ${fromSymbol}→USDC falhou:`, (e as any)?.message);
  }
  return 1; // fallback conservador: assume paridade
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
    inflight.delete(key);
    return rate;
  });
  inflight.set(key, p);
  return p;
}

/** Retorna a taxa em cache sem disparar rede. Undefined se não houver. */
export function peekRwaTokenUsdRate(fromSymbol: RwaPricedSymbol): number | undefined {
  return cache.get(fromSymbol)?.rate;
}
