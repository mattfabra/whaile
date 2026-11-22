/**
 * useLiveApyRates — APYs ao vivo dos produtos da Whaile.
 *
 * Fonte: edge function `apy-rates`, que agrega Sanctum (LSTs), Kamino
 * (supply lending) e DeFiLlama (Ondo USDY, Maple syrupUSDC). O worker
 * cacheia 5 minutos; o cliente cacheia em memória por mais 5 minutos e
 * compartilha a mesma promise entre consumidores para evitar chamadas
 * duplicadas.
 *
 * Fallback: valores estáticos aproximados de mercado — se qualquer fonte
 * falhar, o consumidor ainda recebe um APY razoável.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface LiveApyRates {
  fetchedAt: string;
  staking: { bsol: number; jitosol: number };
  rwa: { ondoUsdy: number; mapleSyrup: number; paxg: number };
  lending: { usdc: number; usdt: number; sol: number };
  source: Record<string, string>;
}

export const FALLBACK_APY: LiveApyRates = {
  fetchedAt: new Date(0).toISOString(),
  staking: { bsol: 7.2, jitosol: 7.7 },
  rwa: { ondoUsdy: 4.5, mapleSyrup: 9.0, paxg: 0 },
  lending: { usdc: 6.5, usdt: 6.5, sol: 3.5 },
  source: { note: 'fallback-client' },
};

const CLIENT_TTL_MS = 5 * 60 * 1000;
const FAILURE_COOLDOWN_MS = 60_000;
let cache: { at: number; rates: LiveApyRates } | null = null;
let inflight: Promise<LiveApyRates> | null = null;
let retryAfter = 0;

export async function getLiveApyRates(): Promise<LiveApyRates> {
  const now = Date.now();
  if (cache && now - cache.at < CLIENT_TTL_MS) return cache.rates;
  if (now < retryAfter) return cache?.rates ?? FALLBACK_APY;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const { data, error } = await supabase.functions.invoke('apy-rates', { body: {} });
      // Supabase returns temporary HTTP errors as data. Do not throw them into
      // preview error telemetry or let each remounted consumer retry immediately.
      if (error) {
        retryAfter = Date.now() + FAILURE_COOLDOWN_MS;
        return cache?.rates ?? FALLBACK_APY;
      }
      const rates = (data as LiveApyRates) ?? FALLBACK_APY;
      cache = { at: Date.now(), rates };
      retryAfter = 0;
      return rates;
    } catch (e) {
      retryAfter = Date.now() + FAILURE_COOLDOWN_MS;
      return cache?.rates ?? FALLBACK_APY;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

export function useLiveApyRates(): LiveApyRates {
  const [rates, setRates] = useState<LiveApyRates>(() => cache?.rates ?? FALLBACK_APY);
  useEffect(() => {
    let mounted = true;
    getLiveApyRates().then((r) => {
      if (mounted) setRates(r);
    });
    return () => {
      mounted = false;
    };
  }, []);
  return rates;
}
