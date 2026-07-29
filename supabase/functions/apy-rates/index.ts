/**
 * apy-rates
 *
 * Retorna APYs "ao vivo" dos produtos da Whaile, buscando das APIs oficiais dos
 * protocolos e caindo em fallback estático se qualquer fonte falhar.
 *
 * Fontes:
 *  - LSTs (bSOL, jitoSOL): Sanctum extra-api
 *  - Kamino supply (USDC/USDT/SOL): Kamino market metrics
 *  - Ondo USDY, Maple syrupUSDC: DeFiLlama /pools (filtro por symbol+chain)
 *
 * Cache: 5 minutos em memória do worker (globalThis).
 */
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

type Rates = {
  fetchedAt: string;
  staking: { bsol: number; jitosol: number };
  rwa: { ondoUsdy: number; mapleSyrup: number; paxg: number };
  lending: { usdc: number; usdt: number; sol: number };
  source: Record<string, string>;
};

const FALLBACK: Rates = {
  fetchedAt: new Date(0).toISOString(),
  staking: { bsol: 7.2, jitosol: 7.7 },
  rwa: { ondoUsdy: 4.5, mapleSyrup: 9.0, paxg: 0 },
  lending: { usdc: 6.5, usdt: 6.5, sol: 3.5 },
  source: { note: 'fallback' },
};

const KAMINO_MAIN_MARKET = '7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF';
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const USDT_MINT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';
const SOL_MINT = 'So11111111111111111111111111111111111111112';

const CACHE_TTL_MS = 5 * 60 * 1000;
type CacheSlot = { at: number; rates: Rates };
const g = globalThis as unknown as { __apyCache?: CacheSlot };

async function tryJson(url: string, ms = 6000): Promise<any | null> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  }
}

async function fetchSanctumLstApys(): Promise<{ bsol?: number; jitosol?: number }> {
  // Sanctum extra-api: usa mints (símbolos costumam retornar 0)
  const BSOL_MINT = 'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1';
  const JITOSOL_MINT = 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn';
  const data = await tryJson(
    `https://extra-api.sanctum.so/v1/apy/latest?lst=${BSOL_MINT}&lst=${JITOSOL_MINT}`,
  );
  if (!data?.apys) return {};
  const b = Number(data.apys[BSOL_MINT]);
  const j = Number(data.apys[JITOSOL_MINT]);
  // Sanctum às vezes retorna 0.0 — tratamos como inválido para cair no fallback DeFiLlama.
  return {
    bsol: Number.isFinite(b) && b > 0 ? b * 100 : undefined,
    jitosol: Number.isFinite(j) && j > 0 ? j * 100 : undefined,
  };
}

async function fetchLlamaLstApys(): Promise<{ bsol?: number; jitosol?: number }> {
  const data = await tryJson('https://yields.llama.fi/pools', 10000);
  const list = data?.data;
  if (!Array.isArray(list)) return {};
  let bsol: number | undefined;
  let jitosol: number | undefined;
  for (const p of list) {
    if (p?.chain !== 'Solana') continue;
    const proj = String(p?.project || '').toLowerCase();
    const sym = String(p?.symbol || '').toUpperCase();
    const apy = Number(p?.apy);
    if (!Number.isFinite(apy) || apy <= 0) continue;
    if (!bsol && proj === 'blazestake' && sym === 'BSOL') bsol = apy;
    if (!jitosol && proj === 'jito-liquid-staking' && sym === 'JITOSOL') jitosol = apy;
    if (bsol && jitosol) break;
  }
  return { bsol, jitosol };
}

async function fetchKaminoSupplyApys(): Promise<{ usdc?: number; usdt?: number; sol?: number }> {
  const data = await tryJson(
    `https://api.kamino.finance/kamino-market/${KAMINO_MAIN_MARKET}/reserves/metrics`,
  );
  const list = Array.isArray(data) ? data : data?.reserves;
  if (!Array.isArray(list)) return {};
  const out: { usdc?: number; usdt?: number; sol?: number } = {};
  for (const r of list) {
    const mint: string = r?.liquidityMint || r?.mint || r?.reserve?.liquidityMint;
    // supplyApy pode vir como fração (0.065) ou percentual (6.5); normalizamos.
    const raw = Number(r?.supplyApy ?? r?.metrics?.supplyApy);
    if (!Number.isFinite(raw)) continue;
    const pct = raw <= 1 ? raw * 100 : raw;
    if (mint === USDC_MINT) out.usdc = pct;
    else if (mint === USDT_MINT) out.usdt = pct;
    else if (mint === SOL_MINT) out.sol = pct;
  }
  return out;
}

async function fetchLlamaRwa(): Promise<{ ondoUsdy?: number; mapleSyrup?: number }> {
  const data = await tryJson('https://yields.llama.fi/pools', 10000);
  const list = data?.data;
  if (!Array.isArray(list)) return {};
  let ondo: number | undefined;
  let maple: number | undefined;
  for (const p of list) {
    if (p?.chain !== 'Solana') continue;
    const sym = String(p?.symbol || '').toUpperCase();
    const proj = String(p?.project || '').toLowerCase();
    const apy = Number(p?.apy);
    if (!Number.isFinite(apy)) continue;
    if (!ondo && proj.includes('ondo') && sym.includes('USDY')) ondo = apy;
    if (!maple && proj.includes('maple') && sym.includes('SYRUPUSDC')) maple = apy;
    if (ondo && maple) break;
  }
  return { ondoUsdy: ondo, mapleSyrup: maple };
}

async function buildRates(): Promise<Rates> {
  const [lst, lstLlama, kam, rwa] = await Promise.all([
    fetchSanctumLstApys(),
    fetchLlamaLstApys(),
    fetchKaminoSupplyApys(),
    fetchLlamaRwa(),
  ]);
  const src: Record<string, string> = {};
  const bsolLlama = lstLlama.bsol;
  const jitoLlama = lstLlama.jitosol;
  const bsol = lst.bsol ?? bsolLlama ?? FALLBACK.staking.bsol;
  const jitosol = lst.jitosol ?? jitoLlama ?? FALLBACK.staking.jitosol;
  src.bsol = lst.bsol != null ? 'sanctum' : bsolLlama != null ? 'defillama' : 'fallback';
  src.jitosol = lst.jitosol != null ? 'sanctum' : jitoLlama != null ? 'defillama' : 'fallback';


  const usdc = kam.usdc ?? FALLBACK.lending.usdc;
  const usdt = kam.usdt ?? FALLBACK.lending.usdt;
  const sol = kam.sol ?? FALLBACK.lending.sol;
  src.kaminoUsdc = kam.usdc != null ? 'kamino' : 'fallback';
  src.kaminoUsdt = kam.usdt != null ? 'kamino' : 'fallback';
  src.kaminoSol = kam.sol != null ? 'kamino' : 'fallback';

  const ondo = rwa.ondoUsdy ?? FALLBACK.rwa.ondoUsdy;
  const maple = rwa.mapleSyrup ?? FALLBACK.rwa.mapleSyrup;
  src.ondoUsdy = rwa.ondoUsdy != null ? 'defillama' : 'fallback';
  src.mapleSyrup = rwa.mapleSyrup != null ? 'defillama' : 'fallback';

  return {
    fetchedAt: new Date().toISOString(),
    staking: { bsol, jitosol },
    rwa: { ondoUsdy: ondo, mapleSyrup: maple, paxg: 0 },
    lending: { usdc, usdt, sol },
    source: src,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const now = Date.now();
    if (g.__apyCache && now - g.__apyCache.at < CACHE_TTL_MS) {
      return new Response(JSON.stringify(g.__apyCache.rates), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
      });
    }
    const rates = await buildRates();
    g.__apyCache = { at: now, rates };
    return new Response(JSON.stringify(rates), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ ...FALLBACK, error: String(e) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  }
});
