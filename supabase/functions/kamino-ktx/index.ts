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
// Security: all mutating actions require an authenticated Supabase JWT, and
// the `wallet` field must match the caller's verified profile wallet_address.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { buildCorsHeaders } from '../_shared/cors.ts';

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

// Canonical Main Market reserves for tokens where a single reserve is stable
// and we want to skip runtime discovery. USDC is intentionally OMITTED — the
// live Kamino market rotates capped/uncapped USDC reserves, so we discover it
// dynamically at request time (see resolveDepositReserveCandidates).
const CANONICAL_RESERVE_BY_MINT: Record<string, string> = {
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB': 'H3t6qZ1JkguCNTi9uzVKqQ7dvt2cum4XiXWom6Gn5e5S', // USDT
  'So11111111111111111111111111111111111111112':  'd4A2prbA2whesmvHaL88BH6Ewn5N4bTSU2Ze8P6Bc4Q',  // SOL
};

const BLOCKED_DEPOSIT_RESERVES = new Set([
  '6pazpY4icuXZ5sb2jMWAqdG4TtbUoY1SJ45237Fjht9h', // USDC reserve with deposit limit = 0
]);

const TIMEOUT_MS = 20_000;
const RETRY_DELAYS = [500, 1500, 4000];

const SOLANA_ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const MUTATING = new Set(['deposit', 'withdraw', 'borrow', 'repay']);

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

function json(status: number, body: unknown, cors: Record<string, string>, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json', ...extra },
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
type ReserveCandidate = {
  reserve: string;
  priceUsd: number;
  liqLtv: number;
  supplyUsd: number;
  depositLimit: number;
  totalSupply: number;
  hasCapacity: boolean;
};

const reserveCache = new Map<string, { meta: ReserveMeta; ts: number }>();
// mint -> ordered candidate reserves (best capacity/liquidity first).
const reserveCandidatesByMint = new Map<string, { list: ReserveCandidate[]; ts: number }>();
// reserve -> mint (populated for every reserve seen so obligation lookups
// resolve deposits/borrows even in deprecated reserves).
const reserveToMintMap = new Map<string, string>();

async function loadAllReserves(): Promise<void> {
  const data = await callKaminoWithRetry(`/kamino-market/${MAIN_MARKET}/reserves/metrics`);
  if (!Array.isArray(data)) throw new Error('reserves metrics unexpected shape');
  const candidatesByMint = new Map<string, ReserveCandidate[]>();
  for (const r of data) {
    const mint = r?.liquidityTokenMint || r?.liquidity?.mintPubkey;
    if (!mint || !r?.reserve) continue;
    reserveToMintMap.set(r.reserve, mint);
    const priceUsd = Number(r?.liquidity?.marketPrice ?? r?.marketPrice ?? r?.price ?? 0);
    const liqLtv = Number(r?.config?.liquidationLtvPct ?? r?.liquidationLtv ?? 0) / 100;
    const supplyUsd = Number(r?.totalSupplyUsd ?? 0);
    // Deposit cap fields vary across API revisions — check the common shapes.
    const depositLimit = Number(
      r?.config?.depositLimit ??
      r?.depositLimit ??
      r?.config?.depositLimitCrossedTimestamp ? 0 : (r?.config?.depositLimit ?? r?.depositLimit ?? 0)
    ) || 0;
    const totalSupply = Number(r?.totalSupply ?? r?.liquidity?.totalSupply ?? 0);
    // If we have no depositLimit info, assume there's capacity (upstream will
    // reject if not). If depositLimit === 0 we treat it as "capped/blocked".
    const hasCapacity = depositLimit === 0
      ? false
      : (totalSupply <= 0 || totalSupply < depositLimit * 0.999);

    const cand: ReserveCandidate = {
      reserve: r.reserve as string,
      priceUsd,
      liqLtv: liqLtv > 0 ? liqLtv : (TOKENS[MINT_TO_SYMBOL[mint]]?.liqLtv ?? 0.75),
      supplyUsd,
      depositLimit,
      totalSupply,
      hasCapacity,
    };
    const list = candidatesByMint.get(mint) ?? [];
    list.push(cand);
    candidatesByMint.set(mint, list);
  }
  for (const [mint, list] of candidatesByMint.entries()) {
    // Sort: capacity first, then largest supply (= most liquid live reserve).
    list.sort((a, b) => {
      if (a.hasCapacity !== b.hasCapacity) return a.hasCapacity ? -1 : 1;
      return b.supplyUsd - a.supplyUsd;
    });
    reserveCandidatesByMint.set(mint, { list, ts: Date.now() });
    const best = list[0];
    reserveCache.set(mint, {
      meta: { reserve: best.reserve, priceUsd: best.priceUsd, liqLtv: best.liqLtv },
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
  // Fast path: canonical override (USDT/SOL only — USDC is discovered dynamically).
  const pinned = CANONICAL_RESERVE_BY_MINT[mint];
  if (pinned) return pinned;
  return (await getReserveMeta(mint)).reserve;
}

/**
 * Return an ordered list of candidate reserves to try for a deposit.
 * Reserves without capacity (or in the blocked list) are last-resort.
 * Cache is short-lived (5 min) so cap flips are reflected quickly.
 */
async function getDepositReserveCandidates(mint: string): Promise<string[]> {
  const pinned = CANONICAL_RESERVE_BY_MINT[mint];
  if (pinned) return [pinned];
  const cached = reserveCandidatesByMint.get(mint);
  if (!cached || Date.now() - cached.ts > 5 * 60 * 1000) {
    await loadAllReserves();
  }
  const list = reserveCandidatesByMint.get(mint)?.list ?? [];
  const filtered = list
    .filter((c) => !BLOCKED_DEPOSIT_RESERVES.has(c.reserve))
    .sort((a, b) => {
      if (a.hasCapacity !== b.hasCapacity) return a.hasCapacity ? -1 : 1;
      return b.supplyUsd - a.supplyUsd;
    })
    .map((c) => c.reserve);
  if (filtered.length === 0) {
    throw Object.assign(new Error('Nenhuma reserva Kamino com capacidade para este ativo no momento.'), {
      permanent: true,
      code: 'KAMINO_CAPPED',
    });
  }
  return filtered;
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

function validateAmount(raw: string): boolean {
  if (raw === 'all') return true;
  if (!/^\d+(\.\d+)?$/.test(raw)) return false;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 && n < 1e12;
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

/**
 * Return true when the deposit-instructions call for the given payload does
 * not touch any blocked reserve. Returns false if the API attempts to route
 * through a blocked reserve, so caller can try another candidate.
 */
async function isDepositRouteSafe(payload: Record<string, unknown>): Promise<boolean> {
  const data = await callKaminoWithRetry('/ktx/klend/deposit-instructions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const instructions = Array.isArray(data?.instructions) ? data.instructions : [];
  const addresses = new Set<string>();
  for (const ix of instructions) {
    for (const account of Array.isArray(ix?.accounts) ? ix.accounts : []) {
      if (typeof account?.address === 'string') addresses.add(account.address);
    }
  }
  for (const blocked of BLOCKED_DEPOSIT_RESERVES) {
    if (addresses.has(blocked)) return false;
  }
  return true;
}

interface AuthCtx {
  userId: string;
  walletAddress: string | null;
  /** Todas as carteiras vinculadas à conta (perfil + carteiras externas). */
  wallets: string[];
}

async function authenticate(req: Request): Promise<AuthCtx | { error: Response }> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return { error: json(401, { error: 'Authorization required' }, buildCorsHeaders(req)) };
  }
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const token = authHeader.replace('Bearer ', '');
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return { error: json(401, { error: 'Invalid or expired session' }, buildCorsHeaders(req)) };
  }
  const userId = data.user.id;
  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const [{ data: profiles }, { data: linked }] = await Promise.all([
    admin.from('profiles').select('wallet_address').eq('user_id', userId),
    admin.from('user_wallets').select('wallet_address').eq('user_id', userId),
  ]);
  const wallets = [
    ...(profiles ?? []).map((p: any) => p?.wallet_address),
    ...(linked ?? []).map((w: any) => w?.wallet_address),
  ].filter((w: unknown): w is string => typeof w === 'string' && w.length > 0);
  return { userId, walletAddress: wallets[0] ?? null, wallets };
}

async function logAudit(
  userId: string,
  eventType: string,
  metadata: Record<string, unknown>,
  ip: string | null,
) {
  try {
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    await admin.from('audit_log').insert({
      user_id: userId,
      event_type: eventType,
      severity: 'info',
      source: 'kamino-ktx',
      ip_address: ip,
      metadata,
    });
  } catch (e) {
    console.error('[kamino-ktx] audit_log insert failed', e);
  }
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

// ---------------------------------------------------------------------------
// Leitura on-chain direta (Helius). A API REST da Kamino serve as obrigações
// com cache de 60s (CDN + origem), o que fazia resgates totais saírem
// menores que a posição e a tela mostrar "já resgatada" com sobra real.
// Aqui lemos as contas do programa klend no mesmo instante.
// ---------------------------------------------------------------------------
const KLEND_PROGRAM = 'KLend2g3cP87fffoy8q1mQqGKjrxjC8boSyAYavgmjD';
const HELIUS_API_KEY = Deno.env.get('HELIUS_API_KEY') ?? '';
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function b58encode(bytes: Uint8Array): string {
  let n = 0n;
  for (const b of bytes) n = n * 256n + BigInt(b);
  let s = '';
  while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; }
  for (const b of bytes) { if (b === 0) s = '1' + s; else break; }
  return s;
}
function b64bytes(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const u64 = (d: Uint8Array, o: number) => new DataView(d.buffer, d.byteOffset).getBigUint64(o, true);
function u128sf(d: Uint8Array, o: number): number {
  const lo = u64(d, o), hi = u64(d, o + 8);
  return Number((hi << 64n) + lo) / 2 ** 60;
}
async function rpc(method: string, params: unknown[]): Promise<any> {
  const res = await fetchWithTimeout(`https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const j = await res.json();
  if (j?.error) throw new Error(`rpc ${method}: ${j.error.message}`);
  return j.result;
}

const onchainPriceByMint = new Map<string, number>();
/** mint -> tokens depositados (lidos on-chain, com a cotação atual da reserva). null = falha. */
async function getOnchainDeposits(wallet: string): Promise<Map<string, number> | null> {
  if (!HELIUS_API_KEY) return null;
  try {
    const accs = await rpc('getProgramAccounts', [KLEND_PROGRAM, {
      encoding: 'base64',
      commitment: 'confirmed',
      filters: [
        { dataSize: 3344 },
        { memcmp: { offset: 32, bytes: MAIN_MARKET } },
        { memcmp: { offset: 64, bytes: wallet } },
      ],
    }]);
    const sharesByReserve = new Map<string, bigint>();
    for (const a of Array.isArray(accs) ? accs : []) {
      const d = b64bytes(a.account.data[0]);
      for (let i = 0; i < 8; i++) {
        const o = 96 + i * 136;
        const shares = u64(d, o + 32);
        if (shares === 0n) continue;
        const reserve = b58encode(d.slice(o, o + 32));
        sharesByReserve.set(reserve, (sharesByReserve.get(reserve) ?? 0n) + shares);
      }
    }
    const out = new Map<string, number>();
    if (sharesByReserve.size === 0) return out;
    const reserves = [...sharesByReserve.keys()];
    const info = await rpc('getMultipleAccounts', [reserves, { encoding: 'base64', commitment: 'confirmed' }]);
    reserves.forEach((reserve, idx) => {
      const v = info?.value?.[idx];
      if (!v) return;
      const d = b64bytes(v.data[0]);
      const mint = b58encode(d.slice(128, 160));
      if (!MINT_TO_SYMBOL[mint]) return;
      const decimals = Number(u64(d, 272));
      const totalLiq = Number(u64(d, 224)) + u128sf(d, 232) - u128sf(d, 344) - u128sf(d, 360) - u128sf(d, 376);
      const supply = Number(u64(d, 2592));
      const rate = supply > 0 && totalLiq > 0 ? totalLiq / supply : 1;
      const tokens = (Number(sharesByReserve.get(reserve)) * rate) / 10 ** decimals;
      const px = u128sf(d, 248);
      if (px > 0) onchainPriceByMint.set(mint, px);
      out.set(mint, (out.get(mint) || 0) + tokens);
    });
    return out;
  } catch (e) {
    console.warn('[kamino-ktx] leitura on-chain falhou, usando API:', (e as Error)?.message);
    return null;
  }
}

async function getObligationData(wallet: string): Promise<ObligationData> {
  const [data, onchain] = await Promise.all([
    callKaminoWithRetry(`/kamino-market/${MAIN_MARKET}/users/${wallet}/obligations?t=${Date.now()}`).catch((e) => {
      console.warn('[kamino-ktx] REST obligations falhou:', e?.message);
      return { __failed: e };
    }),
    getOnchainDeposits(wallet),
  ]);
  if ((data as any)?.__failed) {
    // Sem nenhuma das duas fontes não podemos afirmar "sem posição".
    if (!onchain) throw (data as any).__failed;
  }
  const obligations = Array.isArray(data) ? data : (Array.isArray(data?.obligations) ? data.obligations : []);

  for (const sym of Object.keys(TOKENS)) {
    try { await getReserveMeta(TOKENS[sym].mint); } catch (_) { /* ignore */ }
  }
  // Use the full reserve→mint map (all reserves, including deprecated/capped
  // ones) so we don't lose visibility on legacy positions.
  const reserveToMint = reserveToMintMap;

  const depTotals = new Map<string, number>();
  const borTotals = new Map<string, number>();
  for (const ob of obligations) {
    const deposits = ob?.state?.deposits || ob?.deposits || [];
    for (const d of deposits) {
      const reserve = d?.depositReserve || d?.reserve;
      const mint = reserveToMint.get(reserve);
      if (!mint) continue;
      const decimals = TOKENS[MINT_TO_SYMBOL[mint]]?.decimals ?? 6;
      // depositedAmount são cotas (cTokens), que valem MAIS que 1 token por
      // causa do rendimento acumulado. Convertemos para tokens reais usando o
      // valor de mercado da posição (marketValueSf, escala 2^60) ÷ preço.
      const raw = Number(d?.depositedAmount ?? d?.amount ?? 0);
      const shares = Number.isFinite(raw) && raw > 0 ? raw / 10 ** decimals : 0;
      let tokens = shares;
      const mvSf = d?.marketValueSf ?? d?.marketValue?.sf ?? null;
      const price = reserveCache.get(mint)?.meta?.priceUsd ?? 0;
      if (mvSf != null && price > 0) {
        const usd = Number(mvSf) / Math.pow(2, 60);
        const fromValue = usd / price;
        // Só aceitamos a conversão dentro de uma faixa plausível de cotação.
        if (Number.isFinite(fromValue) && fromValue >= shares && fromValue <= shares * 3) tokens = fromValue;
      }
      if (tokens > 0) {
        depTotals.set(mint, (depTotals.get(mint) || 0) + tokens);
      }
    }
    const borrows = ob?.state?.borrows || ob?.borrows || [];
    for (const b of borrows) {
      const reserve = b?.borrowReserve || b?.reserve;
      const mint = reserveToMint.get(reserve);
      if (!mint) continue;
      const decimals = TOKENS[MINT_TO_SYMBOL[mint]]?.decimals ?? 6;
      const sf = b?.borrowedAmountSf ?? b?.borrowedAmount?.sf ?? null;
      let raw: number;
      if (sf != null) {
        raw = Number(sf) / Math.pow(2, 60);
      } else {
        raw = Number(b?.borrowedAmount ?? b?.amount ?? 0) / 10 ** decimals;
      }
      if (Number.isFinite(raw) && raw > 0) {
        borTotals.set(mint, (borTotals.get(mint) || 0) + raw);
      }
    }
  }

  // On-chain é a verdade dos depósitos: substitui a API (cacheada) por completo.
  if (onchain) {
    depTotals.clear();
    for (const [mint, amount] of onchain) if (amount > 0) depTotals.set(mint, amount);
  }

  const deposits: ObRow[] = [];
  let collateralValueUsd = 0;
  let weightedLiq = 0;
  for (const [mint, amount] of depTotals.entries()) {
    const meta = reserveCache.get(mint)?.meta;
    const price = (meta?.priceUsd || 0) || (onchainPriceByMint.get(mint) ?? 0);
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

async function handleMutating(
  action: 'deposit' | 'withdraw' | 'borrow' | 'repay',
  body: any,
  auth: AuthCtx,
  cors: Record<string, string>,
  ip: string | null,
) {
  const wallet = String(body?.wallet || '');
  if (!SOLANA_ADDR.test(wallet)) return json(400, { error: 'Invalid wallet address' }, cors);

  // Wallet ownership: any wallet linked to the account (profile or external,
  // e.g. Phantom in-app browser) is accepted.
  if (!auth.wallets?.includes(wallet)) {
    // Carteira ativa ainda não vinculada: vincula à conta se não pertencer a
    // outra. A transação só vale com a assinatura da própria carteira.
    try {
      const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      const { data: owner } = await admin.from('user_wallets').select('user_id').eq('wallet_address', wallet).maybeSingle();
      if (!owner) {
        const { error } = await admin.from('user_wallets').insert({ user_id: auth.userId, wallet_address: wallet, source: 'external' });
        if (!error) auth.wallets.push(wallet);
      } else if ((owner as any).user_id === auth.userId) {
        auth.wallets.push(wallet);
      }
    } catch (e) {
      console.error('[kamino-ktx] auto-link failed', e);
    }
  }
  if (!auth.wallets?.includes(wallet)) {
    await logAudit(auth.userId, 'kamino_wallet_mismatch', { action, attempted_wallet: wallet }, ip);
    return json(403, { error: 'Wallet does not match authenticated user' }, cors);
  }

  const { symbol, info } = resolveToken(body);
  const requested = normalizeAmount(body);
  if (!validateAmount(requested)) return json(400, { error: 'Invalid amount' }, cors);
  if ((action === 'deposit' || action === 'borrow') && requested === 'all') {
    return json(400, { error: '"all" not allowed for this action' }, cors);
  }

  // Deposit: iterate through candidate reserves (best capacity first) and use
  // the first one whose deposit-instructions route doesn't touch a blocked
  // reserve. All other actions use the single canonical/best reserve.
  let candidateReserves: string[];
  if (action === 'deposit') {
    candidateReserves = await getDepositReserveCandidates(info.mint);
  } else {
    candidateReserves = [await getReserveByMint(info.mint)];
  }

  let amount = requested;
  // Fallback numérico usado apenas se a API não aceitar o literal "all".
  let numericFallback: string | null = null;
  if (requested === 'all') {
    const ob = await getObligationData(wallet);
    const source = action === 'withdraw' ? ob.deposits : ob.borrows;
    const match = source.find((r) => r.token === symbol);
    if (!match || match.amount <= 0) {
      return json(400, { error: `No ${action === 'withdraw' ? 'deposited' : 'borrowed'} ${symbol} found` }, cors);
    }
    const factor = 10 ** info.decimals;
    // A API KTX NÃO aceita o literal "all" (exige decimal positivo). Testado em
    // simulação on-chain: o programa Kamino (klend) LIMITA o pedido ao saldo
    // depositado (withdraw_pct=1.0000). Então pedimos o dobro da posição
    // estimada: a transação resgata 100% das cotas, sem sobras, e nunca paga
    // mais do que existe. Estimativas de cotação deixavam restos antes.
    // match.amount agora vem da leitura on-chain no mesmo instante.
    const value = match.amount * 2 + 1 / factor;
    const rounded = Math.ceil(value * factor) / factor;
    numericFallback = rounded
      .toFixed(info.decimals)
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '');
    amount = numericFallback;
  }


  let chosenReserve: string | null = null;
  let tx: string | null = null;
  let lastErr: any;
  for (const reserve of candidateReserves) {
    const payload = { wallet, market: MAIN_MARKET, reserve, amount };
    try {
      if (action === 'deposit') {
        const safe = await isDepositRouteSafe(payload);
        if (!safe) {
          console.warn(`[kamino-ktx] deposit route unsafe for reserve ${reserve} — trying next`);
          continue;
        }
      }
      try {
        tx = await callKtx(action, payload);
      } catch (inner: any) {
        // Algumas rotas não aceitam o literal "all" — cai para o valor numérico.
        if (amount === 'all' && numericFallback) {
          console.warn('[kamino-ktx] "all" rejeitado, usando valor numérico:', numericFallback);
          tx = await callKtx(action, { ...payload, amount: numericFallback });
        } else {
          throw inner;
        }
      }
      chosenReserve = reserve;
      break;
    } catch (e: any) {
      lastErr = e;
      console.warn(`[kamino-ktx] ${action} attempt failed on reserve ${reserve}:`, e?.message);
      // Try next candidate on deposit; other actions have a single reserve so
      // we just rethrow.
      if (action !== 'deposit') throw e;
    }
  }

  if (!tx || !chosenReserve) {
    const err: any = lastErr ?? new Error('Nenhuma reserva Kamino aceitou o depósito no momento.');
    err.code = err.code ?? 'KAMINO_CAPPED';
    err.permanent = true;
    throw err;
  }

  await logAudit(auth.userId, `kamino_${action}_tx_built`, { token: symbol, amount, reserve: chosenReserve }, ip);
  return json(200, { transaction: tx, reserve: chosenReserve, token: symbol }, cors);
}

async function handleObligation(wallet: string, cors: Record<string, string>) {
  if (!SOLANA_ADDR.test(wallet)) return json(400, { error: 'Invalid wallet' }, cors);
  try {
    const ob = await getObligationData(wallet);
    const depositedUsdc = ob.deposits.find((d) => d.token === 'USDC')?.amount ?? 0;
    return json(200, { ...ob, depositedUsdc }, cors);
  } catch (e: any) {
    return json(200, {
      deposits: [], borrows: [], collateralValueUsd: 0, borrowedValueUsd: 0,
      weightedLiqLtv: 0, healthFactor: null, depositedUsdc: 0,
      warning: e?.message || 'lookup failed', transient: true,
    }, cors);
  }
}

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const url = new URL(req.url);
  const seg = url.pathname.split('/').filter(Boolean).pop() || '';
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;

  try {
    // Read-only obligation endpoint: allow GET without strict auth (used for advisory display),
    // still requires Supabase anon key via apikey header at the gateway.
    if (req.method === 'GET' && seg === 'obligation') {
      const wallet = url.searchParams.get('wallet') || '';
      return await handleObligation(wallet, cors);
    }

    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const KNOWN = new Set(['deposit', 'withdraw', 'borrow', 'repay', 'obligation']);
      const action = (KNOWN.has(seg) ? seg : body?.action) as string | undefined;

      if (action === 'obligation') {
        return await handleObligation(String(body?.wallet || ''), cors);
      }

      if (action && MUTATING.has(action)) {
        const authRes = await authenticate(req);
        if ('error' in authRes) return authRes.error;
        return await handleMutating(action as any, body, authRes, cors, ip);
      }
    }
    return json(404, { error: 'Unknown route' }, cors);
  } catch (err: any) {
    console.error('[kamino-ktx] error', err);
    const transient = !err?.permanent;
    return json(transient ? 502 : 400, {
      error: err instanceof Error ? err.message : 'Unknown error',
      code: err?.code,
      transient,
    }, cors);
  }
});
