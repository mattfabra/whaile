/**
 * CoinGecko Pro API helper for edge functions.
 * Key never leaves the server: Deno.env COINGECKO_PRO_API_KEY.
 * Base: https://pro-api.coingecko.com/api/v3  Header: x-cg-pro-api-key
 */

const PRO_BASE = "https://pro-api.coingecko.com/api/v3";
const PUBLIC_BASE = "https://api.coingecko.com/api/v3";

export function getCoinGeckoProKey(): string {
  return (
    Deno.env.get("COINGECKO_PRO_API_KEY") ||
    Deno.env.get("COINGECKO_API_KEY") ||
    ""
  ).trim();
}

export function coinGeckoBaseUrl(): string {
  return getCoinGeckoProKey() ? PRO_BASE : PUBLIC_BASE;
}

export async function coinGeckoFetch(
  pathAndQuery: string,
  init?: RequestInit,
): Promise<Response> {
  const key = getCoinGeckoProKey();
  const base = key ? PRO_BASE : PUBLIC_BASE;
  const path = pathAndQuery.startsWith("/") ? pathAndQuery : `/${pathAndQuery}`;
  const headers = new Headers(init?.headers || {});
  headers.set("Accept", "application/json");
  if (key) headers.set("x-cg-pro-api-key", key);
  return fetch(`${base}${path}`, { ...init, headers });
}

/** simple/price com change 24h — ids separados por vírgula. */
export async function fetchSimplePrices(
  ids: string[],
): Promise<Record<string, { usd?: number; usd_24h_change?: number }>> {
  const unique = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
  if (!unique.length) return {};
  const qs = `ids=${encodeURIComponent(unique.join(","))}&vs_currencies=usd&include_24hr_change=true`;
  const res = await coinGeckoFetch(`/simple/price?${qs}`);
  if (!res.ok) {
    console.warn("[coingeckoPro] simple/price", res.status);
    return {};
  }
  return (await res.json()) as Record<string, { usd?: number; usd_24h_change?: number }>;
}

export async function pingCoinGeckoPro(): Promise<{ ok: boolean; pro: boolean; status: number }> {
  const key = getCoinGeckoProKey();
  const res = await coinGeckoFetch("/ping");
  return { ok: res.ok, pro: Boolean(key), status: res.status };
}
