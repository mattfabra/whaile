/**
 * Preço de compra pelo histórico da carteira na blockchain (somente leitura).
 * Cada entrada do ativo vira uma compra: quando a mesma transação pagou em dólar digital,
 * vale o valor pago; nas demais, vale o preço do ativo naquele dia. Saídas reduzem o lote
 * pelo custo médio. Nada aqui assina, envia ou altera operações.
 */
import { PublicKey } from '@solana/web3.js';
import { getSolanaConnection } from '@/services/solana/rpc';
import { fetchJupiterMintHistory, fetchPriceHistory } from '@/services/crypto/coingeckoApi';

const USD_STABLE_MINTS = new Set([
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
]);
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_SIGNATURES = 80;
const SIGNATURES_PER_ACCOUNT = 60;
/** SOL moves below this are network fees and account rent, not purchases or sales. */
const SOL_DUST = 0.003;

export interface BalanceEvent {
  /** Unix ms. */
  at: number;
  /** Change in the asset balance (token units). */
  delta: number;
  /** Change in USD stablecoins in the same transaction (negative when the user paid). */
  stableDelta: number;
}

export interface PurchaseBasis {
  /** Average purchase cost in BRL per token unit still held. */
  avgCostBrl: number;
  /** Units currently held on-chain (unscaled). */
  heldAmount: number;
  /** True when part of the balance predates the history that was read. */
  partial: boolean;
  purchases: number;
}

export type DayPrice = (at: number) => number | null;

/**
 * Weighted-average purchase cost from balance events, oldest first.
 * Returns null when any purchase cannot be priced: the result is never guessed.
 */
export function computePurchaseBasis(input: {
  events: BalanceEvent[];
  currentAmount: number;
  isStable: boolean;
  priceUsdAt: DayPrice;
  usdBrlAt: DayPrice;
}): PurchaseBasis | null {
  const { events, currentAmount, isStable, priceUsdAt, usdBrlAt } = input;
  if (!(currentAmount > 0) || events.length === 0) return null;
  const ordered = [...events].sort((a, b) => a.at - b.at);
  const eps = Math.max(currentAmount, 1) * 1e-9;
  const moved = ordered.reduce((sum, e) => sum + e.delta, 0);
  const opening = currentAmount - moved;

  let amount = 0;
  let costBrl = 0;
  let purchases = 0;
  let partial = false;

  const buy = (qty: number, at: number, paidUsd: number | null): boolean => {
    const fx = usdBrlAt(at);
    if (!(fx > 0)) return false;
    let usd = paidUsd;
    if (!(usd > 0)) {
      const price = isStable ? 1 : priceUsdAt(at);
      if (!(price > 0)) return false;
      usd = qty * price;
    }
    amount += qty;
    costBrl += usd * fx;
    purchases += 1;
    return true;
  };

  if (opening > eps) {
    // Saldo anterior ao histórico lido: entra pelo preço do primeiro dia lido.
    partial = true;
    if (!buy(opening, ordered[0].at, null)) return null;
  }
  for (const e of ordered) {
    if (e.delta > eps) {
      const paid = !isStable && e.stableDelta < 0 ? -e.stableDelta : null;
      if (!buy(e.delta, e.at, paid)) return null;
    } else if (e.delta < -eps && amount > 0) {
      const left = Math.max(0, amount + e.delta);
      costBrl = left <= eps ? 0 : costBrl * (left / amount);
      amount = left <= eps ? 0 : left;
    }
  }
  if (!(amount > eps) || !(costBrl > 0)) return null;
  return { avgCostBrl: costBrl / amount, heldAmount: currentAmount, partial, purchases };
}

/** Nearest real sample to a moment, within a tolerance; null when there is none. */
export function nearestSample(series: [number, number][], at: number, toleranceMs: number): number | null {
  let best: number | null = null;
  let bestGap = Infinity;
  for (const [ts, value] of series) {
    const gap = Math.abs(ts - at);
    if (gap < bestGap && value > 0) { bestGap = gap; best = value; }
  }
  return bestGap <= toleranceMs ? best : null;
}

/** Daily USD/BRL of the last ~400 days, from the first real source that answers. */
async function loadUsdBrlDaily(): Promise<[number, number][]> {
  const start = new Date(Date.now() - 400 * DAY_MS).toISOString().slice(0, 10);
  const sources: Array<() => Promise<[number, number][]>> = [
    async () => {
      const res = await fetch(`https://api.frankfurter.dev/v1/${start}..?base=USD&symbols=BRL`);
      if (!res.ok) throw new Error('fx');
      const rates = (await res.json())?.rates || {};
      return Object.entries(rates).map(
        ([day, value]) => [Date.parse(`${day}T15:00:00Z`), Number((value as { BRL?: number })?.BRL)] as [number, number],
      );
    },
    async () => {
      const res = await fetch('https://economia.awesomeapi.com.br/json/daily/USD-BRL/400');
      if (!res.ok) throw new Error('fx');
      const rows = await res.json();
      return (Array.isArray(rows) ? rows : []).map(
        (r: { timestamp?: string; bid?: string }) => [Number(r.timestamp) * 1000, Number(r.bid)] as [number, number],
      );
    },
  ];
  for (const source of sources) {
    const series = (await source().catch(() => [])).filter(([ts, rate]) => Number.isFinite(ts) && rate > 0);
    if (series.length > 0) return series;
  }
  throw new Error('fx');
}

async function loadAssetHistory(symbol: string, mint: string | undefined, days: number): Promise<[number, number][]> {
  const bySymbol = await fetchPriceHistory(symbol, days).catch(() => null);
  const prices = (bySymbol?.prices as [number, number][] | undefined) || [];
  if (prices.length > 1) return prices;
  if (mint) return fetchJupiterMintHistory(mint, days).catch(() => []);
  return [];
}

const rawUi = (b: { uiTokenAmount?: { amount?: string; decimals?: number } }) =>
  Number(b?.uiTokenAmount?.amount || 0) / 10 ** Number(b?.uiTokenAmount?.decimals || 0);

async function pool<T, R>(items: T[], size: number, run: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await run(items[i]);
      }
    }),
  );
  return out;
}

const cache = new Map<string, { at: number; value: PurchaseBasis | null }>();
const CACHE_MS = 5 * 60 * 1000;

export interface PurchaseBasisRequest {
  wallet: string;
  symbol: string;
  mint?: string;
  isNative?: boolean;
}

/** Reads the wallet's history for one asset and returns its purchase cost; null when it cannot be known. */
export async function loadPurchaseBasis(req: PurchaseBasisRequest): Promise<PurchaseBasis | null> {
  const key = `${req.wallet}:${req.isNative ? 'native' : req.mint}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  const value = await readPurchaseBasis(req).catch(() => null);
  cache.set(key, { at: Date.now(), value });
  return value;
}

async function readPurchaseBasis(req: PurchaseBasisRequest): Promise<PurchaseBasis | null> {
  const connection = getSolanaConnection();
  const owner = new PublicKey(req.wallet);
  const native = !!req.isNative;
  if (!native && !req.mint) return null;

  let accounts: PublicKey[];
  let currentAmount: number;
  if (native) {
    accounts = [owner];
    currentAmount = (await connection.getBalance(owner)) / 1e9;
  } else {
    const held = await connection.getParsedTokenAccountsByOwner(owner, { mint: new PublicKey(req.mint!) });
    accounts = held.value.map((a) => a.pubkey);
    currentAmount = held.value.reduce((sum, a) => {
      const info = (a.account.data as any)?.parsed?.info?.tokenAmount;
      return sum + Number(info?.amount || 0) / 10 ** Number(info?.decimals || 0);
    }, 0);
  }
  if (!(currentAmount > 0) || accounts.length === 0) return null;

  const lists = await Promise.all(
    accounts.map((a) => connection.getSignaturesForAddress(a, { limit: SIGNATURES_PER_ACCOUNT })),
  );
  const seen = new Map<string, { signature: string; slot: number }>();
  for (const list of lists) for (const s of list) if (!s.err) seen.set(s.signature, { signature: s.signature, slot: s.slot });
  const signatures = [...seen.values()].sort((a, b) => b.slot - a.slot).slice(0, MAX_SIGNATURES);
  if (signatures.length === 0) return null;

  const readTx = async (signature: string) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const tx = await connection
        .getParsedTransaction(signature, { maxSupportedTransactionVersion: 0, commitment: 'confirmed' })
        .catch(() => null);
      if (tx) return tx;
      await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
    }
    return null;
  };
  const txs = await pool(signatures, 3, (s) => readTx(s.signature));
  // Uma transação que não pôde ser lida deixaria o custo errado: melhor não mostrar.
  if (txs.some((tx) => !tx || !tx.meta || !tx.blockTime)) return null;

  const events: BalanceEvent[] = [];
  for (const tx of txs) {
    const meta = tx!.meta!;
    const sum = (list: any[] | null | undefined, match: (mint: string) => boolean) =>
      (list || []).filter((b) => b.owner === req.wallet && match(b.mint)).reduce((s, b) => s + rawUi(b), 0);
    const stableDelta =
      sum(meta.postTokenBalances, (m) => USD_STABLE_MINTS.has(m)) - sum(meta.preTokenBalances, (m) => USD_STABLE_MINTS.has(m));
    let delta: number;
    if (native) {
      const keys = tx!.transaction.message.accountKeys;
      const index = keys.findIndex((k: any) => (k.pubkey?.toBase58?.() ?? String(k.pubkey ?? k)) === req.wallet);
      if (index < 0) continue;
      const fee = index === 0 ? meta.fee : 0;
      delta = (meta.postBalances[index] - meta.preBalances[index] + fee) / 1e9;
      if (Math.abs(delta) < SOL_DUST) continue;
    } else {
      delta = sum(meta.postTokenBalances, (m) => m === req.mint) - sum(meta.preTokenBalances, (m) => m === req.mint);
    }
    if (delta === 0) continue;
    events.push({ at: tx!.blockTime! * 1000, delta, stableDelta });
  }
  if (events.length === 0) return null;

  const isStable = !native && USD_STABLE_MINTS.has(req.mint!);
  const oldest = Math.min(...events.map((e) => e.at));
  const ageDays = Math.ceil((Date.now() - oldest) / DAY_MS) + 1;
  const [fx, history] = await Promise.all([
    loadUsdBrlDaily(),
    isStable ? Promise.resolve([] as [number, number][]) : loadAssetHistory(req.symbol, req.mint, ageDays <= 85 ? 90 : 365),
  ]);
  return computePurchaseBasis({
    events,
    currentAmount,
    isStable,
    priceUsdAt: (at) => nearestSample(history, at, 2 * DAY_MS),
    usdBrlAt: (at) => nearestSample(fx, at, 5 * DAY_MS),
  });
}
