import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { jsonResponse } from "../_shared/jsonResponse.ts"
import { rateLimit } from "../_shared/guard.ts";
import { getMarketHistoryId } from "./symbolIds.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const guard = rateLimit(req, corsHeaders, { name: "price-proxy", limit: 120 });
  if (guard) return guard;

  try {
    const url = new URL(req.url);
    const symbol = url.searchParams.get('symbol');
    const days = url.searchParams.get('days') || '1';

    if (!symbol) {
      return new Response(
        JSON.stringify({ error: 'Symbol parameter is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const coinId = getMarketHistoryId(symbol);
    const mintRaw = url.searchParams.get('mint');
    const mint = mintRaw && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mintRaw) ? mintRaw : null;

    if (!coinId && !mint) {
      // A wallet may contain any SPL token. Missing market history is an
      // expected empty result, not a failed request or fabricated price series.
      return await jsonResponse(req, {
        prices: [], market_caps: [], total_volumes: [], unavailable: true,
      }, { headers: corsHeaders, cacheSeconds: 30 });
    }

    // Determine interval based on days
    let interval = '';
    const daysNum = parseInt(days);
    
    if (daysNum >= 2 && daysNum <= 90) {
      // CoinGecko automatically provides hourly data for 2-90 days
      interval = '';
    } else if (daysNum > 90) {
      interval = '&interval=daily';
    }

    const daysParam = encodeURIComponent(String(Number.isFinite(daysNum) && daysNum > 0 ? daysNum : 1));
    if (!coinId && mint) {
      // Tokens without a CoinGecko id (xStocks) use Jupiter's real on-chain
      // price candles by mint. Sparse markets stay sparse; nothing is filled in.
      const d = Number.isFinite(daysNum) && daysNum > 0 ? daysNum : 1;
      const [intervalKey, candles] = d <= 1 ? ['15_MINUTE', 96] : d <= 7 ? ['1_HOUR', 168] : d <= 30 ? ['4_HOUR', 180] : ['1_DAY', Math.min(d, 365)];
      const windowStart = Date.now() - d * 24 * 60 * 60 * 1000;
      const inWindow = (list: [number, number][]) => list.filter(([ts]) => ts >= windowStart).length;
      const readCandles = async (): Promise<[number, number][]> => {
        const jupUrl = `https://datapi.jup.ag/v2/charts/${mint}?interval=${intervalKey}&to=${Date.now()}&candles=${candles}&type=price&quote=usd`;
        const jr = await fetch(jupUrl, { headers: { Accept: 'application/json' } });
        if (!jr.ok) { await jr.text(); return []; }
        const jd = await jr.json();
        return (Array.isArray(jd?.candles) ? jd.candles : [])
          .filter((c: { time?: number; close?: number }) => Number.isFinite(c?.time) && Number.isFinite(c?.close) && (c.close as number) > 0)
          .map((c: { time: number; close: number }) => [c.time * 1000, c.close] as [number, number]);
      };
      // Real market history of the token by its Solana address.
      const readMarket = async (): Promise<[number, number][]> => {
        const key = (Deno.env.get("COINGECKO_PRO_API_KEY") || Deno.env.get("COINGECKO_API_KEY") || "").trim();
        const base = key ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
        const cr = await fetch(
          `${base}/coins/solana/contract/${mint}/market_chart?vs_currency=usd&days=${daysParam}${d > 90 ? '&interval=daily' : ''}`,
          { headers: { Accept: 'application/json', 'User-Agent': 'CryptoApp/1.0', ...(key ? { 'x-cg-pro-api-key': key } : {}) } },
        );
        if (!cr.ok) { await cr.text(); return []; }
        const cd = await cr.json();
        return (Array.isArray(cd?.prices) ? cd.prices : [])
          .filter((p: unknown) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && p[1] > 0);
      };
      // Tokens traded by direct quotes (Ondo stocks) have few or stale on-chain candles, so the
      // app asks for market history first (market=1); other mints only use it when candles are missing.
      const marketFirst = url.searchParams.get('market') === '1';
      let series: [number, number][] = [];
      let source = 'candles';
      if (marketFirst) {
        series = await readMarket().catch(() => []);
        source = 'market';
        if (inWindow(series) < 8) { series = await readCandles().catch(() => []); source = 'candles'; }
      } else {
        series = await readCandles().catch(() => []);
        if (inWindow(series) < 8) {
          const market = await readMarket().catch(() => []);
          if (inWindow(market) > inWindow(series)) { series = market; source = 'market'; }
        }
      }
      return await jsonResponse(req, {
        prices: series, market_caps: [], total_volumes: [], source, ...(series.length === 0 ? { unavailable: true } : {}),
      }, { headers: corsHeaders, cacheSeconds: 60 });
    }

    // Pro key (COINGECKO_PRO_API_KEY) uses pro-api + x-cg-pro-api-key; sem key cai no público.
    const proKey = (Deno.env.get("COINGECKO_PRO_API_KEY") || Deno.env.get("COINGECKO_API_KEY") || "").trim();
    const cgBase = proKey ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
    const coingeckoUrl = `${cgBase}/coins/${coinId}/market_chart?vs_currency=usd&days=${daysParam}${interval}`;
    
    console.log(`Fetching data from: ${coingeckoUrl}${proKey ? " (pro)" : ""}`);

    const cgHeaders: Record<string, string> = {
      'Accept': 'application/json',
      'User-Agent': 'CryptoApp/1.0'
    };
    if (proKey) cgHeaders['x-cg-pro-api-key'] = proKey;

    const response = await fetch(coingeckoUrl, { headers: cgHeaders });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('CoinGecko API error:', response.status, errorText);
      
      return new Response(
        JSON.stringify({ 
          error: 'Failed to fetch price data', 
          details: errorText,
          status: response.status 
        }),
        { 
          status: response.status, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const data = await response.json();
    
    console.log(`Successfully fetched ${data.prices?.length || 0} price points for ${symbol}`);

    return await jsonResponse(req, data, { headers: corsHeaders, cacheSeconds: 30 });

  } catch (error) {
    console.error('Proxy error:', error);
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error', 
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});