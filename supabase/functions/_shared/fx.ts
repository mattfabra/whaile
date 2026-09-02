// Fonte única de câmbio USD/BRL para todas as edge functions.
// A AwesomeAPI responde 429 com frequência; quando isso acontecia cada função
// caía num valor fixo (5,50 / 5,70) e as cotações saíam erradas em até 12%.
// Aqui usamos uma cascata de fontes reais e só devolvemos 0 se TODAS falharem.

let cached: { rate: number; at: number } | null = null;
const TTL_MS = 5 * 60 * 1000;

async function tryFetch(url: string, pick: (json: any) => number): Promise<number> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return 0;
    const json = await res.json();
    const rate = Number(pick(json) || 0);
    return Number.isFinite(rate) && rate > 0 ? rate : 0;
  } catch {
    return 0;
  }
}

/** Cotação USD/BRL real. Retorna 0 quando nenhuma fonte responde. */
export async function fetchUsdBrlRate(): Promise<number> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.rate;

  const sources: Array<() => Promise<number>> = [
    () => tryFetch("https://economia.awesomeapi.com.br/json/last/USD-BRL", (j) => j?.USDBRL?.bid),
    () => tryFetch("https://api.coinbase.com/v2/exchange-rates?currency=USD", (j) => j?.data?.rates?.BRL),
    () => tryFetch("https://open.er-api.com/v6/latest/USD", (j) => j?.rates?.BRL),
  ];

  for (const source of sources) {
    const rate = await source();
    if (rate > 0) {
      cached = { rate, at: Date.now() };
      return rate;
    }
  }

  console.error("[fx] nenhuma fonte de USD/BRL respondeu");
  return cached?.rate ?? 0;
}
