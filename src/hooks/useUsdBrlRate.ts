import { useSharedPoll } from '@/utils/sharedPoll';

const KEY = 'usd-brl-rate';
const INTERVAL_MS = 5 * 60 * 1000;

async function tryFetch(url: string, pick: (json: any) => number): Promise<number | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const rate = Number(pick(json));
    return Number.isFinite(rate) && rate > 0 ? rate : null;
  } catch {
    return null;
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

  for (const source of sources) {
    const rate = await source();
    if (rate) return rate;
  }
  return null;
}

/**
 * Cotação USD-BRL compartilhada: um único fetch e um único timer para toda a
 * aplicação, independentemente de quantos componentes usarem o hook.
 */
export const useUsdBrlRate = () => {
  const rate = useSharedPoll<number>(KEY, fetchUsdBrl, INTERVAL_MS);
  return { rate, isLoading: rate === null };
};
