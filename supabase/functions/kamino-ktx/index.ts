// kamino-ktx — proxy to Kamino KTX REST + multi-token obligation lookup.
// Browser cannot call api.kamino.finance directly (CORS). This function
// exposes deposit / withdraw / obligation for SOL, USDC and USDT on the
// Kamino main market.
//
//   POST  { action: "deposit",  wallet, token, amount }         -> { transaction }
//   POST  { action: "withdraw", wallet, token, amount | "all" } -> { transaction }
//   POST  { action: "obligation", wallet }                      -> { deposits: [...], depositedUsdc }
//   GET   /obligation?wallet=...                                -> same
//
// Legacy compat: when `token` is omitted, USDC is assumed and the response
// keeps the `depositedUsdc` field for older RWA callers.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const KAMINO_API = 'https://api.kamino.finance';
const MAIN_MARKET = '7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF';

const TOKENS: Record<string, { mint: string; decimals: number }> = {
  USDC: { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6 },
  USDT: { mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6 },
  SOL:  { mint: 'So11111111111111111111111111111111111111112',  decimals: 9 },
};
const MINT_TO_SYMBOL: Record<string, string> = Object.fromEntries(
  Object.entries(TOKENS).map(([sym, info]) => [info.mint, sym]),
);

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

const reserveCache = new Map<string, { reserve: string; ts: number }>();
async function getReserveByMint(mint: string): Promise<string> {
  const cached = reserveCache.get(mint);
  if (cached && Date.now() - cached.ts < 60 * 60 * 1000) return cached.reserve;
  const data = await callKaminoWithRetry(`/kamino-market/${MAIN_MARKET}/reserves/metrics`);
  if (!Array.isArray(data)) throw new Error('reserves metrics unexpected shape');
  const found = data.find((r: any) => (r?.liquidityTokenMint || r?.liquidity?.mintPubkey) === mint);
  if (!found?.reserve) throw new Error(`reserve not found for mint ${mint}`);
  reserveCache.set(mint, { reserve: found.reserve, ts: Date.now() });
  return found.reserve;
}

function resolveToken(input: any): { symbol: string; info: { mint: string; decimals: number } } {
  const sym = String(input?.token || 'USDC').toUpperCase();
  const info = TOKENS[sym];
  if (!info) throw Object.assign(new Error(`unsupported token: ${sym}`), { permanent: true });
  return { symbol: sym, info };
}

function normalizeAmount(body: any): string | 'all' {
  if (body?.amount === 'all' || body?.amountUsdc === 'all') return 'all';
  const raw = body?.amount ?? body?.amountUsdc ?? '';
  return String(raw);
}

async function handleDeposit(body: any) {
  const wallet = String(body?.wallet || '');
  const { symbol, info } = resolveToken(body);
  const amount = normalizeAmount(body);
  if (!wallet || wallet.length < 32 || !amount || amount === 'all' || Number(amount) <= 0) {
    return json(400, { error: 'Invalid wallet or amount' });
  }
  const reserve = await getReserveByMint(info.mint);
  const data = await callKaminoWithRetry('/ktx/klend/deposit', {
    method: 'POST',
    body: JSON.stringify({ wallet, market: MAIN_MARKET, reserve, amount }),
  });
  const txBase64 = data?.transaction || (typeof data === 'string' ? data : null);
  if (typeof txBase64 !== 'string') return json(502, { error: 'No transaction returned by Kamino', transient: true });
  return json(200, { transaction: txBase64, reserve, token: symbol });
}

async function handleWithdraw(body: any) {
  const wallet = String(body?.wallet || '');
  const { symbol, info } = resolveToken(body);
  const requested = normalizeAmount(body);
  if (!wallet || wallet.length < 32 || !requested) {
    return json(400, { error: 'Invalid wallet or amount' });
  }
  const reserve = await getReserveByMint(info.mint);
  let amount = requested;
  if (requested === 'all') {
    const deposits = await getDeposits(wallet);
    const match = deposits.find((d) => d.token === symbol);
    if (!match || match.amount <= 0) {
      return json(400, { error: `No deposited ${symbol} found for this wallet on Kamino main market` });
    }
    const factor = 10 ** info.decimals;
    amount = (Math.floor(match.amount * factor) / factor).toFixed(info.decimals).replace(/0+$/, '').replace(/\.$/, '');
    console.log('[kamino-ktx] withdraw all resolved', { wallet, token: symbol, amount });
  }
  const data = await callKaminoWithRetry('/ktx/klend/withdraw', {
    method: 'POST',
    body: JSON.stringify({ wallet, market: MAIN_MARKET, reserve, amount }),
  });
  const txBase64 = data?.transaction || (typeof data === 'string' ? data : null);
  if (typeof txBase64 !== 'string') return json(502, { error: 'No transaction returned by Kamino', transient: true });
  return json(200, { transaction: txBase64, reserve, token: symbol });
}

interface DepositRow { token: string; amount: number; mint: string }

async function getDeposits(wallet: string): Promise<DepositRow[]> {
  const data = await callKaminoWithRetry(`/kamino-market/${MAIN_MARKET}/users/${wallet}/obligations`);
  const obligations = Array.isArray(data) ? data : (Array.isArray(data?.obligations) ? data.obligations : []);

  // Build mint -> reserve map so we can correlate reserves back to tokens.
  // Each obligation deposit references a reserve address; resolve once per call.
  const reserveToMint = new Map<string, string>();
  for (const sym of Object.keys(TOKENS)) {
    try {
      const reserve = await getReserveByMint(TOKENS[sym].mint);
      reserveToMint.set(reserve, TOKENS[sym].mint);
    } catch (e) {
      console.warn(`[kamino-ktx] reserve lookup failed for ${sym}:`, (e as Error).message);
    }
  }

  const totals = new Map<string, number>(); // mint -> amount
  for (const ob of obligations) {
    const deposits = ob?.state?.deposits || ob?.deposits || [];
    for (const d of deposits) {
      const reserve = d?.depositReserve || d?.reserve;
      const mint = reserveToMint.get(reserve);
      if (!mint) continue;
      const decimals = TOKENS[MINT_TO_SYMBOL[mint]]?.decimals ?? 6;
      const raw = Number(d?.depositedAmount ?? d?.amount ?? 0);
      if (Number.isFinite(raw) && raw > 0) {
        totals.set(mint, (totals.get(mint) || 0) + raw / 10 ** decimals);
      }
    }
  }

  return Array.from(totals.entries()).map(([mint, amount]) => ({
    token: MINT_TO_SYMBOL[mint],
    mint,
    amount,
  }));
}

async function handleObligation(wallet: string) {
  if (!wallet || wallet.length < 32) return json(400, { error: 'Invalid wallet' });
  try {
    const deposits = await getDeposits(wallet);
    const depositedUsdc = deposits.find((d) => d.token === 'USDC')?.amount ?? 0;
    console.log('[kamino-ktx] obligation', { wallet, deposits });
    return json(200, { deposits, depositedUsdc });
  } catch (e: any) {
    return json(200, { deposits: [], depositedUsdc: 0, warning: e?.message || 'lookup failed', transient: true });
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const url = new URL(req.url);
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
