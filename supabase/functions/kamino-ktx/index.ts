// kamino-ktx — proxy to Kamino KTX REST + multi-token obligation lookup.
// Browser cannot call api.kamino.finance directly (CORS). This function
// exposes deposit / withdraw / borrow / repay / obligation for SOL, USDC and
// USDT on the Kamino main market.
//
//   POST { action: "deposit"|"withdraw", wallet, token, amount|"all" }
//   POST { action: "borrow"|"repay",     wallet, token, amount|"all" }
//   POST { action: "obligation",         wallet }
//   GET  /obligation?wallet=...
//
// Obligation response:
//   {
//     deposits: [{ token, mint, amount, valueUsd }],
//     borrows:  [{ token, mint, amount, valueUsd }],
//     collateralValueUsd, borrowedValueUsd,
//     healthFactor,  // null when no borrows
//     liquidationLtv,
//     depositedUsdc // legacy compat
//   }

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const KAMINO_API = 'https://api.kamino.finance';
const MAIN_MARKET = '7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF';

const TOKENS: Record<string, { mint: string; decimals: number; liqLtv: number }> = {
  USDC: { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6, liqLtv: 0.88 },
  USDT: { mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6, liqLtv: 0.85 },
  SOL:  { mint: 'So11111111111111111111111111111111111111112',  decimals: 9, liqLtv: 0.75 },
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

type ReserveMeta = { reserve: string; priceUsd: number; liqLtv: number };
const reserveCache = new Map<string, { meta: ReserveMeta; ts: number }>();

async function loadAllReserves(): Promise<void> {
  const data = await callKaminoWithRetry(`/kamino-market/${MAIN_MARKET}/reserves/metrics`);
  if (!Array.isArray(data)) throw new Error('reserves metrics unexpected shape');
  for (const r of data) {
    const mint = r?.liquidityTokenMint || r?.liquidity?.mintPubkey;
    if (!mint || !r?.reserve) continue;
    const priceUsd = Number(r?.liquidity?.marketPrice ?? r?.marketPrice ?? r?.price ?? 0);
    const liqLtv = Number(r?.config?.liquidationLtvPct ?? r?.liquidationLtv ?? 0) / 100;
    reserveCache.set(mint, {
      meta: { reserve: r.reserve, priceUsd, liqLtv: liqLtv > 0 ? liqLtv : (TOKENS[MINT_TO_SYMBOL[mint]]?.liqLtv ?? 0.75) },
      ts: Date.now(),
    });
  }
}

async function getReserveMeta(mint: string): Promise<ReserveMeta> {
  const cached = reserveCache.get(mint);
  if (cached && Date.now() - cached.ts < 60 * 60 * 1000) return cached.meta;
  await loadAllReserves();
  const fresh = reserveCache.get(mint);
  if (!fresh) throw new Error(`reserve not found for mint ${mint}`);
  return fresh.meta;
}

async function getReserveByMint(mint: string): Promise<string> {
  return (await getReserveMeta(mint)).reserve;
}

function resolveToken(input: any): { symbol: string; info: { mint: string; decimals: number; liqLtv: number } } {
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

async function callKtx(endpoint: string, payload: Record<string, unknown>): Promise<string> {
  const data = await callKaminoWithRetry(`/ktx/klend/${endpoint}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const txBase64 = data?.transaction || (typeof data === 'string' ? data : null);
  if (typeof txBase64 !== 'string') {
    throw Object.assign(new Error('No transaction returned by Kamino'), { transient: true });
  }
  return txBase64;
}

async function handleDeposit(body: any) {
  const wallet = String(body?.wallet || '');
  const { symbol, info } = resolveToken(body);
  const amount = normalizeAmount(body);
  if (!wallet || wallet.length < 32 || !amount || amount === 'all' || Number(amount) <= 0) {
    return json(400, { error: 'Invalid wallet or amount' });
  }
  const reserve = await getReserveByMint(info.mint);
  const tx = await callKtx('deposit', { wallet, market: MAIN_MARKET, reserve, amount });
  return json(200, { transaction: tx, reserve, token: symbol });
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
    const ob = await getObligationData(wallet);
    const match = ob.deposits.find((d) => d.token === symbol);
    if (!match || match.amount <= 0) {
      return json(400, { error: `No deposited ${symbol} found for this wallet on Kamino main market` });
    }
    const factor = 10 ** info.decimals;
    amount = (Math.floor(match.amount * factor) / factor).toFixed(info.decimals).replace(/0+$/, '').replace(/\.$/, '');
  }
  const tx = await callKtx('withdraw', { wallet, market: MAIN_MARKET, reserve, amount });
  return json(200, { transaction: tx, reserve, token: symbol });
}

async function handleBorrow(body: any) {
  const wallet = String(body?.wallet || '');
  const { symbol, info } = resolveToken(body);
  const amount = normalizeAmount(body);
  if (!wallet || wallet.length < 32 || !amount || amount === 'all' || Number(amount) <= 0) {
    return json(400, { error: 'Invalid wallet or amount' });
  }
  const reserve = await getReserveByMint(info.mint);
  const tx = await callKtx('borrow', { wallet, market: MAIN_MARKET, reserve, amount });
  return json(200, { transaction: tx, reserve, token: symbol });
}

async function handleRepay(body: any) {
  const wallet = String(body?.wallet || '');
  const { symbol, info } = resolveToken(body);
  const requested = normalizeAmount(body);
  if (!wallet || wallet.length < 32 || !requested) {
    return json(400, { error: 'Invalid wallet or amount' });
  }
  const reserve = await getReserveByMint(info.mint);
  let amount = requested;
  if (requested === 'all') {
    const ob = await getObligationData(wallet);
    const match = ob.borrows.find((b) => b.token === symbol);
    if (!match || match.amount <= 0) {
      return json(400, { error: `No outstanding ${symbol} borrow found` });
    }
    const factor = 10 ** info.decimals;
    // pay a tiny bit more to fully close
    const padded = match.amount * 1.001;
    amount = (Math.ceil(padded * factor) / factor).toFixed(info.decimals).replace(/0+$/, '').replace(/\.$/, '');
  }
  const tx = await callKtx('repay', { wallet, market: MAIN_MARKET, reserve, amount });
  return json(200, { transaction: tx, reserve, token: symbol });
}

interface ObRow { token: string; mint: string; amount: number; valueUsd: number }
interface ObligationData {
  deposits: ObRow[];
  borrows: ObRow[];
  collateralValueUsd: number;
  borrowedValueUsd: number;
  weightedLiqLtv: number;
  healthFactor: number | null;
}

async function getObligationData(wallet: string): Promise<ObligationData> {
  const data = await callKaminoWithRetry(`/kamino-market/${MAIN_MARKET}/users/${wallet}/obligations`);
  const obligations = Array.isArray(data) ? data : (Array.isArray(data?.obligations) ? data.obligations : []);

  // Resolve known reserves up front
  for (const sym of Object.keys(TOKENS)) {
    try { await getReserveMeta(TOKENS[sym].mint); } catch (_) { /* ignore */ }
  }
  const reserveToMint = new Map<string, string>();
  for (const [mint, entry] of reserveCache.entries()) {
    reserveToMint.set(entry.meta.reserve, mint);
  }

  const depTotals = new Map<string, number>();
  const borTotals = new Map<string, number>();
  for (const ob of obligations) {
    const deposits = ob?.state?.deposits || ob?.deposits || [];
    for (const d of deposits) {
      const reserve = d?.depositReserve || d?.reserve;
      const mint = reserveToMint.get(reserve);
      if (!mint) continue;
      const decimals = TOKENS[MINT_TO_SYMBOL[mint]]?.decimals ?? 6;
      const raw = Number(d?.depositedAmount ?? d?.amount ?? 0);
      if (Number.isFinite(raw) && raw > 0) {
        depTotals.set(mint, (depTotals.get(mint) || 0) + raw / 10 ** decimals);
      }
    }
    const borrows = ob?.state?.borrows || ob?.borrows || [];
    for (const b of borrows) {
      const reserve = b?.borrowReserve || b?.reserve;
      const mint = reserveToMint.get(reserve);
      if (!mint) continue;
      const decimals = TOKENS[MINT_TO_SYMBOL[mint]]?.decimals ?? 6;
      // Kamino stores borrowed amount as scaled fraction (Sf). Try multiple field names.
      const sf = b?.borrowedAmountSf ?? b?.borrowedAmount?.sf ?? null;
      let raw: number;
      if (sf != null) {
        // SF is amount * 2^60 — too large for Number precision but ok for display
        raw = Number(sf) / Math.pow(2, 60);
      } else {
        raw = Number(b?.borrowedAmount ?? b?.amount ?? 0) / 10 ** decimals;
      }
      if (Number.isFinite(raw) && raw > 0) {
        borTotals.set(mint, (borTotals.get(mint) || 0) + raw);
      }
    }
  }

  const deposits: ObRow[] = [];
  let collateralValueUsd = 0;
  let weightedLiq = 0;
  for (const [mint, amount] of depTotals.entries()) {
    const meta = reserveCache.get(mint)?.meta;
    const price = meta?.priceUsd ?? 0;
    const liq = meta?.liqLtv ?? (TOKENS[MINT_TO_SYMBOL[mint]]?.liqLtv ?? 0.75);
    const valueUsd = amount * price;
    collateralValueUsd += valueUsd;
    weightedLiq += valueUsd * liq;
    deposits.push({ token: MINT_TO_SYMBOL[mint], mint, amount, valueUsd });
  }

  const borrows: ObRow[] = [];
  let borrowedValueUsd = 0;
  for (const [mint, amount] of borTotals.entries()) {
    const meta = reserveCache.get(mint)?.meta;
    const price = meta?.priceUsd ?? 0;
    const valueUsd = amount * price;
    borrowedValueUsd += valueUsd;
    borrows.push({ token: MINT_TO_SYMBOL[mint], mint, amount, valueUsd });
  }

  const weightedLiqLtv = collateralValueUsd > 0 ? weightedLiq / collateralValueUsd : 0;
  const healthFactor = borrowedValueUsd > 0
    ? (collateralValueUsd * weightedLiqLtv) / borrowedValueUsd
    : null;

  return { deposits, borrows, collateralValueUsd, borrowedValueUsd, weightedLiqLtv, healthFactor };
}

async function handleObligation(wallet: string) {
  if (!wallet || wallet.length < 32) return json(400, { error: 'Invalid wallet' });
  try {
    const ob = await getObligationData(wallet);
    const depositedUsdc = ob.deposits.find((d) => d.token === 'USDC')?.amount ?? 0;
    console.log('[kamino-ktx] obligation', {
      wallet, deposits: ob.deposits, borrows: ob.borrows, hf: ob.healthFactor,
    });
    return json(200, { ...ob, depositedUsdc });
  } catch (e: any) {
    return json(200, {
      deposits: [], borrows: [], collateralValueUsd: 0, borrowedValueUsd: 0,
      weightedLiqLtv: 0, healthFactor: null, depositedUsdc: 0,
      warning: e?.message || 'lookup failed', transient: true,
    });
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
      const KNOWN = new Set(['deposit', 'withdraw', 'borrow', 'repay', 'obligation']);
      const action = KNOWN.has(seg) ? seg : body?.action;
      switch (action) {
        case 'deposit':    return await handleDeposit(body);
        case 'withdraw':   return await handleWithdraw(body);
        case 'borrow':     return await handleBorrow(body);
        case 'repay':      return await handleRepay(body);
        case 'obligation': return await handleObligation(body?.wallet || '');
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
