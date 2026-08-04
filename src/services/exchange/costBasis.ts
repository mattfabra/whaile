/**
 * costBasis — cotações "fora do React" usadas para congelar o valor investido
 * no momento do aporte.
 *
 * Motivo: o principal das posições é guardado em dólar (RWA) ou em SOL
 * (staking). Se o card converter esse principal para reais com a cotação ao
 * vivo, o "Investido" fica mudando sozinho a cada atualização de câmbio/preço,
 * o que confunde o usuário. Gravando a cotação do dia do aporte, o valor
 * investido em reais passa a ser um número histórico e estável.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://ugbpfywxmeiiouwjoowz.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const CACHE_MS = 60_000;
let brlCache: { value: number; at: number } | null = null;
let solCache: { value: number; at: number } | null = null;

/** Cotação USD/BRL atual (com cache curto). Null se indisponível. */
export const fetchUsdBrlRate = async (): Promise<number | null> => {
  if (brlCache && Date.now() - brlCache.at < CACHE_MS) return brlCache.value;
  try {
    const res = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL');
    const data = await res.json();
    const bid = parseFloat(data?.USDBRL?.bid);
    if (bid > 0) {
      brlCache = { value: bid, at: Date.now() };
      return bid;
    }
  } catch (e) {
    console.warn('[costBasis] falha ao buscar USD-BRL:', e);
  }
  return brlCache?.value ?? null;
};

/** Preço do SOL em USD (CoinGecko com fallback Jupiter). Null se indisponível. */
export const fetchSolUsdPrice = async (): Promise<number | null> => {
  if (solCache && Date.now() - solCache.at < CACHE_MS) return solCache.value;
  try {
    const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd');
    const data = await res.json();
    if (data?.solana?.usd > 0) {
      solCache = { value: data.solana.usd, at: Date.now() };
      return solCache.value;
    }
  } catch {}
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/jupiter-proxy`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        endpoint: 'quote',
        params: {
          inputMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
          outputMint: 'So11111111111111111111111111111111111111112',
          amount: '1000000',
          slippageBps: 50,
        },
      }),
    });
    const quote = await res.json();
    const outAmount = Number(quote?.outAmount || 0);
    if (outAmount > 0) {
      solCache = { value: 1_000_000_000 / outAmount, at: Date.now() };
      return solCache.value;
    }
  } catch {}
  return solCache?.value ?? null;
};

/** Converte um valor em USD para BRL usando a cotação de agora. Null se indisponível. */
export const usdToBrlNow = async (usd: number): Promise<number | null> => {
  const rate = await fetchUsdBrlRate();
  return rate ? usd * rate : null;
};

/** Converte um valor em SOL para BRL usando preço do SOL e câmbio de agora. */
export const solToBrlNow = async (sol: number): Promise<number | null> => {
  const [price, rate] = await Promise.all([fetchSolUsdPrice(), fetchUsdBrlRate()]);
  return price && rate ? sol * price * rate : null;
};
