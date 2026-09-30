import { useSharedPoll } from '@/utils/sharedPoll';

const KEY = 'usd-brl-rate';
const INTERVAL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 4_000;
const CACHE_KEY = 'whaile:usdBrlRate:v1';

const readCachedRate = (): number | null => {
  try {
    const value = Number(localStorage.getItem(CACHE_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
};

async function tryFetch(url: string, pick: (json: any) => number): Promise<number | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const json = await res.json();
    const rate = Number(pick(json));
    if (Number.isFinite(rate) && rate > 0) {
      try { localStorage.setItem(CACHE_KEY, String(rate)); } catch { /* noop */ }
    }
    return Number.isFinite(rate) && rate > 0 ? rate : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Cascata de fontes: a AwesomeAPI estoura cota com frequência e, quando isso
 * acontece, todo valor em reais fica errado. Nunca usamos taxa fixa.
 */
async function fetchUsdBrl(): Promise<number | null> {
  const sources: Array<() => Promise<number | null>> = [
    () => tryFetch('https://economia.awesomeapi.com.br/json/last/USD-BRL', (j) => j?.USDBRL?.bid),
    () => tryFetch('https://api.coinbase.com/v2/exchange-rates?currency=USD', (j) => j?.data?.rates?.BRL),
    () => tryFetch('https://open.er-api.com/v6/latest/USD', (j) => j?.rates?.BRL),
  ];

  // As fontes são independentes. Consultá-las em paralelo impede uma fonte
  // lenta de bloquear todos os valores em reais da Home.
  const rates = await Promise.all(sources.map((source) => source()));
  return rates.find((rate): rate is number => rate !== null) ?? readCachedRate();
}

/**
 * Cotação USD-BRL compartilhada: um único fetch e um único timer para toda a
 * aplicação, independentemente de quantos componentes usarem o hook.
 */
export const useUsdBrlRate = () => {
  const rate = useSharedPoll<number>(KEY, fetchUsdBrl, INTERVAL_MS);
  return { rate, isLoading: rate === null };
};
