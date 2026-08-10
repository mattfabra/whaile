/**
 * rwaCostBasis — fonte única do CUSTO (valor investido) e da VARIAÇÃO das
 * posições de Renda Real.
 *
 * Problema que isso resolve: até aqui o cálculo dependia exclusivamente das
 * linhas de `rwa_investments`. Se o insert falhasse (sessão expirada, RLS,
 * rede) a posição existia on-chain mas o card mostrava "+R$ 0,00 · +0,00%"
 * e uma data errada (fallback de "primeira vez que vi no navegador").
 *
 * Agora o custo vem de três camadas, nessa ordem:
 *  1. Banco (`rwa_investments`) — fonte durável e preferida.
 *  2. Registro local do aporte (gravado ANTES do insert, sempre).
 *  3. Preço de entrada observado — para posições anteriores a esta correção:
 *     na primeira leitura gravamos a cotação atual como referência e a
 *     variação passa a contar a partir dali (data marcada como aproximada).
 *
 * O valor de mercado é SEMPRE `quantidade de token × cotação atual`.
 * Falha de RPC ou de cotação nunca vira zero — mantemos o último valor bom.
 */
import { getRwaTokenUsdRate, peekRwaTokenUsdRate, type RwaPricedSymbol } from './rwaPriceCache';

const LEDGER_KEY = 'whaile:rwa-cost-basis:v1';
const OBSERVED_KEY = 'whaile:rwa-observed-entry:v1';
const QUEUE_KEY = 'whaile:rwa-insert-queue:v1';

export interface LocalRwaEntry {
  /** ISO da data do aporte */
  at: string;
  /** Valor investido em USD (principal) */
  usd: number;
  /** Valor investido em BRL congelado no aporte (null se indisponível) */
  brl: number | null;
  /** Quantidade de token recebida no aporte */
  qty: number;
  tx?: string | null;
}

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown) => {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* armazenamento indisponível — seguimos apenas com o banco */
  }
};

const k = (wallet: string | null | undefined, asset: string) =>
  `${(wallet || '').toLowerCase()}::${asset}`;

// ---------------------------------------------------------------- ledger

type Ledger = Record<string, LocalRwaEntry[]>;

/** Grava o aporte localmente. Chamado ANTES do insert no banco. */
export function recordRwaDeposit(
  wallet: string | null | undefined,
  asset: string,
  entry: LocalRwaEntry,
): void {
  if (!wallet) return;
  const ledger = readJson<Ledger>(LEDGER_KEY, {});
  const list = ledger[k(wallet, asset)] || [];
  list.push(entry);
  ledger[k(wallet, asset)] = list;
  writeJson(LEDGER_KEY, ledger);
}

/** Remove o registro local (após resgate total). */
export function clearLocalRwaDeposits(wallet: string | null | undefined, asset: string): void {
  if (!wallet) return;
  const ledger = readJson<Ledger>(LEDGER_KEY, {});
  delete ledger[k(wallet, asset)];
  writeJson(LEDGER_KEY, ledger);
  const observed = readJson<Record<string, ObservedEntry>>(OBSERVED_KEY, {});
  delete observed[k(wallet, asset)];
  writeJson(OBSERVED_KEY, observed);
}

export function getLocalRwaDeposits(
  wallet: string | null | undefined,
  asset: string,
): LocalRwaEntry[] {
  if (!wallet) return [];
  const ledger = readJson<Ledger>(LEDGER_KEY, {});
  return ledger[k(wallet, asset)] || [];
}

// -------------------------------------------------------- observed entry

interface ObservedEntry {
  at: string;
  rate: number;
  qty: number;
}

/**
 * Preço de referência para posições sem nenhum registro de aporte.
 * Gravado uma única vez, na primeira leitura com cotação válida.
 */
function getOrSetObservedEntry(
  wallet: string | null | undefined,
  asset: string,
  qty: number,
  rate: number,
): ObservedEntry | null {
  if (!wallet || !(qty > 0) || !(rate > 0)) return null;
  const store = readJson<Record<string, ObservedEntry>>(OBSERVED_KEY, {});
  const key = k(wallet, asset);
  if (!store[key]) {
    store[key] = { at: new Date().toISOString(), rate, qty };
    writeJson(OBSERVED_KEY, store);
  }
  return store[key];
}

// ------------------------------------------------------------ retry queue

export interface QueuedRwaInsert {
  wallet_address: string;
  asset: string;
  amount_usdc: number;
  amount_brl: number | null;
  amount_usdy: number;
  tx_hash: string | null;
  created_at: string;
}

export function queueRwaInsert(row: QueuedRwaInsert): void {
  const queue = readJson<QueuedRwaInsert[]>(QUEUE_KEY, []);
  queue.push(row);
  writeJson(QUEUE_KEY, queue);
}

export function readRwaInsertQueue(): QueuedRwaInsert[] {
  return readJson<QueuedRwaInsert[]>(QUEUE_KEY, []);
}

export function writeRwaInsertQueue(queue: QueuedRwaInsert[]): void {
  writeJson(QUEUE_KEY, queue);
}

// ------------------------------------------------------------- resolução

export interface DbRwaRow {
  amount_usdc?: number | null;
  amount_usdy?: number | null;
  amount_brl?: number | null;
  created_at?: string | null;
}

export interface ResolvedRwaPosition {
  /** Principal em USD (valor investido) */
  principalUsd: number;
  /** Principal em BRL congelado no aporte (null = converter ao vivo) */
  investedBrl: number | null;
  /** Quantidade de token usada para precificar */
  tokenQty: number;
  /** Valor de mercado em USD (qty × cotação) */
  marketUsd: number;
  /** Variação com sinal (mercado − principal) */
  variationUsd: number;
  /** Data do aporte (ISO) ou null */
  firstAt: string | null;
  /** true quando a data/custo vieram do preço observado (aproximado) */
  approximate: boolean;
  /** true quando não foi possível obter cotação agora */
  priceUnavailable: boolean;
}

interface ResolveArgs {
  wallet: string | null | undefined;
  asset: string;
  symbol: RwaPricedSymbol;
  dbRows: DbRwaRow[];
  /** Quantidade on-chain do token (null = RPC falhou) */
  onchainQty: number | null;
}

/**
 * Consolida banco + registro local + preço observado e devolve principal,
 * valor de mercado e variação já calculados.
 */
export async function resolveRwaPosition({
  wallet,
  asset,
  symbol,
  dbRows,
  onchainQty,
}: ResolveArgs): Promise<ResolvedRwaPosition> {
  const onchainErrored = onchainQty === null;
  const chainQty = onchainQty ?? 0;

  const dbUsd = dbRows.reduce((s, r) => s + Number(r?.amount_usdc || 0), 0);
  const dbQty = dbRows.reduce((s, r) => s + Number(r?.amount_usdy || 0), 0);
  const dbHasBrl = dbRows.length > 0 && dbRows.every((r) => r?.amount_brl !== null && r?.amount_brl !== undefined);
  const dbBrl = dbRows.reduce((s, r) => s + Number(r?.amount_brl || 0), 0);
  const dbFirstAt = dbRows.length > 0 ? (dbRows[0]?.created_at || null) : null;

  const local = getLocalRwaDeposits(wallet, asset);
  const localUsd = local.reduce((s, e) => s + Number(e.usd || 0), 0);
  const localQty = local.reduce((s, e) => s + Number(e.qty || 0), 0);
  const localHasBrl = local.length > 0 && local.every((e) => e.brl !== null && e.brl !== undefined);
  const localBrl = local.reduce((s, e) => s + Number(e.brl || 0), 0);
  const localFirstAt = local.length > 0
    ? local.map((e) => e.at).sort()[0]
    : null;

  // Camadas 1 e 2: banco tem prioridade; local cobre o que o banco perdeu.
  let principalUsd = dbUsd > 0 ? dbUsd : localUsd;
  let investedBrl: number | null = dbUsd > 0
    ? (dbHasBrl && dbBrl > 0 ? dbBrl : null)
    : (localHasBrl && localBrl > 0 ? localBrl : null);
  let recordedQty = dbUsd > 0 ? dbQty : localQty;
  let firstAt = dbFirstAt || localFirstAt;
  let approximate = false;

  // Cotação atual do token (com cache persistente).
  let rate = 0;
  let priceUnavailable = false;
  try {
    rate = await getRwaTokenUsdRate(symbol);
  } catch {
    rate = peekRwaTokenUsdRate(symbol) || 0;
    priceUnavailable = rate <= 0;
  }

  // Quantidade usada para precificar: on-chain manda quando disponível,
  // limitada pela quantidade registrada para não superavaliar. Se o RPC
  // falhou, usa a quantidade registrada.
  let tokenQty: number;
  if (onchainErrored) {
    tokenQty = recordedQty;
  } else if (recordedQty > 0 && chainQty > 0) {
    tokenQty = Math.min(recordedQty, chainQty);
  } else {
    tokenQty = chainQty > 0 ? chainQty : recordedQty;
  }

  // Camada 3: nenhuma origem de custo, mas há token on-chain.
  if (principalUsd <= 0 && tokenQty > 0 && rate > 0) {
    const observed = getOrSetObservedEntry(wallet, asset, tokenQty, rate);
    if (observed) {
      principalUsd = tokenQty * observed.rate;
      firstAt = firstAt || observed.at;
      approximate = true;
    }
  }

  const marketUsd = rate > 0 && tokenQty > 0 ? tokenQty * rate : principalUsd;
  const variationUsd = principalUsd > 0 && rate > 0 && tokenQty > 0 ? marketUsd - principalUsd : 0;

  return {
    principalUsd,
    investedBrl,
    tokenQty,
    marketUsd,
    variationUsd,
    firstAt,
    approximate,
    priceUnavailable,
  };
}
