// kamino-ktx — clean proxy to Kamino KTX REST + obligation lookup.
// Browser cannot call api.kamino.finance directly (CORS). This function
// exposes only the three operations the RWA frontend needs:
//   POST /deposit  { wallet, amountUsdc }              -> { transaction: base64 }
//   POST /withdraw { wallet, amountUsdc | "all" }      -> { transaction: base64 }
//   GET  /obligation?wallet=...                        -> { depositedUsdc: number }

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const KAMINO_API = 'https://api.kamino.finance';
const MAIN_MARKET = '7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF';
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

const TIMEOUT_MS = 20_000;
const RETRY_DELAYS = [500, 1500, 4000];

function json(status: number, body: unknown, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json', ...extra },
  });
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = TIMEOUT_MS): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

async function callKaminoWithRetry(path: string, init: RequestInit = {}): Promise<any> {
  let lastErr: any;
  for (let attempt = 0; attempt < RETRY_DELAYS.length; attempt++) {
    try {
      const res = await fetchWithTimeout(`${KAMINO_API}${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(init.headers || {}) },
      });
      const text = await res.text();
      if (!res.ok) {
        // Retry only on transient (5xx / 408 / 429)
        if (res.status >= 500 || res.status === 408 || res.status === 429) {
          throw new Error(`upstream ${res.status}: ${text.slice(0, 160)}`);
        }
        const err: any = new Error(`upstream ${res.status}: ${text.slice(0, 200)}`);
        err.permanent = true;
        throw err;
      }
      try { return JSON.parse(text); } catch { return text; }
    } catch (e: any) {
      lastErr = e;
      if (e?.permanent) break;
      if (attempt < RETRY_DELAYS.length - 1) {
        await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt]));
      }
    }
  }
  throw lastErr;
}

let usdcReserveCache: { reserve: string; ts: number } | null = null;
async function getUsdcReserve(): Promise<string> {
  if (usdcReserveCache && Date.now() - usdcReserveCache.ts < 60 * 60 * 1000) {
    return usdcReserveCache.reserve;
  }
  const data = await callKaminoWithRetry(`/kamino-market/${MAIN_MARKET}/reserves/metrics`);
  if (!Array.isArray(data)) throw new Error('reserves metrics unexpected shape');
  const usdc = data.find((r: any) => (r?.liquidityTokenMint || r?.liquidity?.mintPubkey) === USDC_MINT);
  if (!usdc?.reserve) throw new Error('USDC reserve not found');
  usdcReserveCache = { reserve: usdc.reserve, ts: Date.now() };
  return usdc.reserve;
}

async function handleDeposit(body: any) {
  const wallet = String(body?.wallet || '');
  const amount = String(body?.amountUsdc || '');
  if (!wallet || wallet.length < 32 || !amount || Number(amount) <= 0) {
    return json(400, { error: 'Invalid wallet or amountUsdc' });
  }
  const reserve = await getUsdcReserve();
  const data = await callKaminoWithRetry('/ktx/klend/deposit', {
    method: 'POST',
    body: JSON.stringify({ wallet, market: MAIN_MARKET, reserve, amount }),
  });
  const txBase64 = data?.transaction || (typeof data === 'string' ? data : null);
  if (typeof txBase64 !== 'string') return json(502, { error: 'No transaction returned by Kamino', transient: true });
  return json(200, { transaction: txBase64, reserve });
}

async function handleWithdraw(body: any) {
  const wallet = String(body?.wallet || '');
  const requested = body?.amountUsdc === 'all' ? 'all' : String(body?.amountUsdc || '');
  if (!wallet || wallet.length < 32 || !requested) {
    return json(400, { error: 'Invalid wallet or amountUsdc' });
  }
  const reserve = await getUsdcReserve();
  let amount = requested;
  if (requested === 'all') {
    const deposited = await getDepositedUsdc(wallet, reserve);
    if (!(deposited > 0)) {
      return json(400, { error: 'No deposited USDC found for this wallet on Kamino main market' });
    }
    // Round down to 6 decimals to be safe with KTX decimal-positive-amount validator.
    amount = (Math.floor(deposited * 1e6) / 1e6).toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
    console.log('[kamino-ktx] withdraw all resolved', { wallet, deposited, amount });
  }
  const data = await callKaminoWithRetry('/ktx/klend/withdraw', {
    method: 'POST',
    body: JSON.stringify({ wallet, market: MAIN_MARKET, reserve, amount }),
  });
  const txBase64 = data?.transaction || (typeof data === 'string' ? data : null);
  if (typeof txBase64 !== 'string') return json(502, { error: 'No transaction returned by Kamino', transient: true });
  return json(200, { transaction: txBase64, reserve });
}

async function getDepositedUsdc(wallet: string, reserveAddr: string): Promise<number> {
  const data = await callKaminoWithRetry(`/kamino-market/${MAIN_MARKET}/users/${wallet}/obligations`);
  let depositedUsdc = 0;
  const obligations = Array.isArray(data) ? data : (Array.isArray(data?.obligations) ? data.obligations : []);
  for (const ob of obligations) {
    const deposits = ob?.state?.deposits || ob?.deposits || [];
    for (const d of deposits) {
      const reserve = d?.depositReserve || d?.reserve;
      if (reserve !== reserveAddr) continue;
      const raw = Number(d?.depositedAmount ?? d?.amount ?? 0);
      if (Number.isFinite(raw) && raw > 0) depositedUsdc += raw / 1e6;
    }
  }
  return depositedUsdc;
}

async function handleObligation(wallet: string) {
  if (!wallet || wallet.length < 32) return json(400, { error: 'Invalid wallet' });
  try {
    const reserveAddr = await getUsdcReserve();
    const depositedUsdc = await getDepositedUsdc(wallet, reserveAddr);
    console.log('[kamino-ktx] obligation', { wallet, depositedUsdc });
    return json(200, { depositedUsdc });
  } catch (e: any) {
    return json(200, { depositedUsdc: 0, warning: e?.message || 'lookup failed', transient: true });
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const url = new URL(req.url);
  // Path can be /functions/v1/kamino-ktx/deposit OR /deposit depending on the proxy
  const seg = url.pathname.split('/').filter(Boolean).pop() || '';

  try {
    if (req.method === 'GET' && seg === 'obligation') {
      const wallet = url.searchParams.get('wallet') || '';
      return await handleObligation(wallet);
    }
    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      if (seg === 'deposit' || body?.action === 'deposit') return await handleDeposit(body);
      if (seg === 'withdraw' || body?.action === 'withdraw') return await handleWithdraw(body);
      if (seg === 'obligation' || body?.action === 'obligation') {
        return await handleObligation(body?.wallet || '');
      }
    }
    return json(404, { error: 'Unknown route' });
  } catch (err: any) {
    console.error('[kamino-ktx] error', err);
    const transient = !err?.permanent;
    return json(transient ? 502 : 400, {
      error: err instanceof Error ? err.message : 'Unknown error',
      transient,
    });
  }
});
