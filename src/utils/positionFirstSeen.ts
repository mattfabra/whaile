/**
 * positionFirstSeen — local persistence of when we first observed a
 * non-zero balance for a given position (wallet + assetKey).
 *
 * Usado como fallback quando não temos a data real do primeiro depósito
 * (ex.: linhas antigas sem `created_at`, ou saldo detectado apenas via
 * RPC on-chain). Assim conseguimos estimar rendimento acumulado linear
 * (principal * apy/365 * dias) desde que a posição existe para nós.
 */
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
  }
  return store[key];
}

/** Limpa o registro (chamar após resgate total). */
export function clearFirstSeen(wallet: string | null | undefined, assetKey: string) {
  const store = readStore();
  const key = makeKey(wallet, assetKey);
  if (store[key]) {
    delete store[key];
    writeStore(store);
  }
}
