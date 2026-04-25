/**
 * useSolUsdPrice — single source for SOL→USD price across the Positions UI.
 * Falls back to a hardcoded price if both CoinGecko and Jupiter proxy fail.
 */
import { useEffect, useState } from "react";

const FALLBACK = 180;

export const useSolUsdPrice = (): number => {
  const [price, setPrice] = useState<number>(FALLBACK);

  useEffect(() => {
    let cancelled = false;
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://ugbpfywxmeiiouwjoowz.supabase.co";
    const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    const load = async () => {
      try {
        const res = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd");
        const data = await res.json();
        if (!cancelled && data?.solana?.usd) {
          setPrice(data.solana.usd);
          return;
        }
      } catch {}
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
        if (!cancelled) setPrice(outAmount > 0 ? 1_000_000_000 / outAmount : FALLBACK);
      } catch {
        if (!cancelled) setPrice(FALLBACK);
      }
    };

    load();
    const interval = window.setInterval(load, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  return price;
};
