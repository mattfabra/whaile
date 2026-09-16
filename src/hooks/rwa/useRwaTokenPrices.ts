/**
 * useRwaTokenPrices — cotação REAL (em USD) dos tokens de investimento
 * da Whaile: USDY (Dólar Rendendo), syrupUSDC (Crédito Privado Americano)
 * e PAXG (Ouro Digital).
 *
 * Esses tokens NÃO valem US$ 1,00 — tratá-los como stablecoin gera
 * divergência entre "My Wallet" e o card de Posições. Aqui usamos o mesmo
 * cache Jupiter (`rwaPriceCache`) que alimenta o cálculo de rendimento,
 * garantindo que os dois lugares mostrem exatamente o mesmo número.
 */
import { useSharedPoll } from '@/utils/sharedPoll';
import { getRwaTokenUsdRate, peekRwaTokenUsdRate, type RwaPricedSymbol } from './rwaPriceCache';

const SYMBOLS: RwaPricedSymbol[] = ['USDY', 'SYRUPUSDC', 'PAXG'];
const REFRESH_MS = 60_000;

export type RwaTokenPrices = Partial<Record<RwaPricedSymbol, number>>;

/** Normaliza o símbolo do token on-chain para a chave do cache. */
export const toRwaPricedSymbol = (symbol?: string): RwaPricedSymbol | null => {
  const s = (symbol || '').toUpperCase();
  if (s === 'USDY') return 'USDY';
  if (s === 'SYRUPUSDC') return 'SYRUPUSDC';
  if (s === 'PAXG') return 'PAXG';
  return null;
};

const seed = (): RwaTokenPrices => {
  const out: RwaTokenPrices = {};
  for (const s of SYMBOLS) {
    const cached = peekRwaTokenUsdRate(s);
    if (cached) out[s] = cached;
  }
  return out;
};

/**
 * Um único fetch e um único timer para todo o app (sharedPoll), em vez de um
 * par por componente montado.
 */
const loadRwaPrices = async (): Promise<RwaTokenPrices | null> => {
  const entries = await Promise.all(
    SYMBOLS.map(async (s) => {
      try { return [s, await getRwaTokenUsdRate(s)] as const; }
      catch { return [s, null] as const; }
    }),
  );
  const next: RwaTokenPrices = { ...seed() };
  for (const [s, rate] of entries) if (rate !== null && rate > 0) next[s] = rate;
  return Object.keys(next).length ? next : null;
};

export const useRwaTokenPrices = () => {
  const shared = useSharedPoll<RwaTokenPrices>('rwa-token-prices', loadRwaPrices, REFRESH_MS);
  const prices = shared ?? seed();

  /** Preço em USD de 1 unidade do token, ou null se ainda não carregado. */
  const getUsdPrice = (symbol?: string): number | null => {
    const key = toRwaPricedSymbol(symbol);
    if (!key) return null;
    return prices[key] ?? null;
  };

  return { prices, getUsdPrice, isRwaToken: (s?: string) => toRwaPricedSymbol(s) !== null };
};
