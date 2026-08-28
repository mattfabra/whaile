/**
 * Dispara (uma vez a cada 24h por par) o aviso no WhatsApp quando uma posição
 * de liquidez sai da faixa de preço. A detecção acontece no cliente porque só o
 * SDK da Meteora sabe os bins da posição; o edge function faz a deduplicação
 * final e o envio.
 */
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const ALERT_TTL_MS = 24 * 60 * 60 * 1000;
const inFlight = new Set<string>();

const storageKey = (wallet: string, pair: string) => `whaile-liq-range-alert:${wallet}:${pair}`;

const recentlyAlerted = (wallet: string, pair: string) => {
  try {
    const raw = window.localStorage.getItem(storageKey(wallet, pair));
    return !!raw && Date.now() - Number(raw) < ALERT_TTL_MS;
  } catch {
    return false;
  }
};

export function useLiquidityRangeAlerts(
  walletAddress: string | null,
  positions: Array<{ poolKey: string; outOfRange: boolean }>,
) {
  useEffect(() => {
    if (!walletAddress) return;
    const targets = positions.filter((p) => p.outOfRange);
    if (targets.length === 0) return;

    (async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return;

      for (const p of targets) {
        const key = `${walletAddress}:${p.poolKey}`;
        if (inFlight.has(key) || recentlyAlerted(walletAddress, p.poolKey)) continue;
        inFlight.add(key);
        try {
          await supabase.functions.invoke("liquidity-range-alert", {
            body: { pair: p.poolKey, walletAddress },
            headers: { Authorization: `Bearer ${token}` },
          });
          try {
            window.localStorage.setItem(storageKey(walletAddress, p.poolKey), String(Date.now()));
          } catch {}
        } catch (err) {
          console.warn("[useLiquidityRangeAlerts] falha ao avisar", p.poolKey, err);
        } finally {
          inFlight.delete(key);
        }
      }
    })();
  }, [walletAddress, positions]);
}
