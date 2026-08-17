/**
 * useSolUsdPrice — single source for SOLUSD price across the Positions UI.
 * Returns null until a real market price is available.
 *
 * Usa o agendador compartilhado: um fetch/timer para toda a aplicação,
 * mesmo com vários cards de posição montados ao mesmo tempo.
 */
import { useSharedPoll } from "@/utils/sharedPoll";

const KEY = "sol-usd-price";
const INTERVAL_MS = 60_000;

async function fetchSolUsd(): Promise<number | null> {
  const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://ugbpfywxmeiiouwjoowz.supabase.co";
  const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  try {
    const res = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd");
    const data = await res.json();
    if (data?.solana?.usd) return data.solana.usd as number;
  } catch {
    /* cai no fallback Jupiter */
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/jupiter-proxy`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        endpoint: "quote",
        params: {
          inputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
          outputMint: "So11111111111111111111111111111111111111112",
          amount: "1000000",
          slippageBps: 50,
        },
      }),
    });
    const quote = await res.json();
    const outAmount = Number(quote?.outAmount || 0);
    if (outAmount > 0) return 1_000_000_000 / outAmount;
  } catch {
    /* mantém último valor conhecido */
  }

  return null;
}

export const useSolUsdPrice = (): number | null => {
  return useSharedPoll<number>(KEY, fetchSolUsd, INTERVAL_MS);
};
