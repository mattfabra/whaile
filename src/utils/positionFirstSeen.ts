/**
 * positionFirstSeen — local persistence of when we first observed a
 * non-zero balance for a given position (wallet + assetKey).
 *
 * Usado como fallback quando não temos a data real do primeiro depósito
 * (ex.: linhas antigas sem `created_at`, ou saldo detectado apenas via
 * RPC on-chain). Assim conseguimos estimar rendimento acumulado linear
 * (principal * apy/365 * dias) desde que a posição existe para nós.
 */
import { pushPositionBasis, clearPositionBasisRemote } from "@/lib/sync/positionBasisSync";

const STORAGE_KEY = "whaile:position-first-seen";

type Store = Record<string, string>;

const readStore = (): Store => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Store) : {};
  } catch {
    return {};
  }
};

const writeStore = (store: Store) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* noop */
  }
};

const makeKey = (wallet: string | null | undefined, assetKey: string) =>
  `${(wallet || "anon").toLowerCase()}::${assetKey}`;

/**
 * Retorna o ISO da primeira vez que vimos essa posição com saldo > 0.
 * Se ainda não existir e `hasBalance` for true, grava now() e retorna.
 * Se `hasBalance` for false, retorna null.
 */
export function getOrSetFirstSeen(
  wallet: string | null | undefined,
  assetKey: string,
  hasBalance: boolean,
): string | null {
  if (!hasBalance) return null;
  const store = readStore();
  const key = makeKey(wallet, assetKey);
  if (!store[key]) {
    store[key] = new Date().toISOString();
    writeStore(store);
    pushPositionBasis(wallet, assetKey, { firstSeenAt: store[key] });
  }
  return store[key];
}

/**
 * Data "grudenta" de início da posição.
 *
 * Problema que isso resolve: dependendo da aba/momento, a data do primeiro
 * aporte pode vir do banco, do RPC (primeira atividade do token) ou do
 * fallback local — e o card ficava trocando de data ao navegar. Aqui
 * congelamos a PRIMEIRA data válida que enxergamos para a posição e sempre
 * devolvemos a mesma, independente da fonte que respondeu naquele render.
 */
export function getStickyDate(
  wallet: string | null | undefined,
  assetKey: string,
  candidate: string | null | undefined,
): string | null {
  const store = readStore();
  const key = makeKey(wallet, `date::${assetKey}`);
  const existing = store[key];
  if (existing) return existing;
  if (!candidate) return null;
  const parsed = new Date(candidate);
  if (Number.isNaN(parsed.getTime())) return null;
  store[key] = parsed.toISOString();
  writeStore(store);
  pushPositionBasis(wallet, assetKey, { startedAt: store[key] });
  return store[key];
}

/** Limpa o registro (chamar após resgate total). */
export function clearFirstSeen(wallet: string | null | undefined, assetKey: string) {
  const store = readStore();
  const key = makeKey(wallet, assetKey);
  const dateKey = makeKey(wallet, `date::${assetKey}`);
  let dirty = false;
  if (store[key]) {
    delete store[key];
    dirty = true;
  }
  if (store[dateKey]) {
    delete store[dateKey];
    dirty = true;
  }
  if (dirty) writeStore(store);
  clearPositionBasisRemote(wallet, assetKey);
}
