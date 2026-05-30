/**
 * Cross-instance + persistent cache of last-known-good RWA balances.
 *
 * Each `useMapleSyrup()` / `useKaminoUsdc()` / `useProtectedRwa()` call has
 * its own React state. Without a shared cache, a newly mounted component
 * instance starts at 0 and — if its first on-chain refresh hits an RPC blip,
 * if the DB query returns an empty array, or simply after a page reload —
 * stays at 0, making the position card disappear from the UI even though
 * the user still holds the position on-chain.
 *
 * The cache is mirrored to localStorage so values survive a full page reload.
 *
 * Rules:
 *  - Only overwrite the cache with positive values, OR with an explicit
 *    confirmed-zero (after a successful resgate).
 *  - Reads return the last-known-good balance, never erasing it on transient
 *    failures.
 */

const STORAGE_KEY = 'rwaBalanceCache.v1';

const cache = new Map<string, number>();

// Hydrate from localStorage on module load (browser only).
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          const n = Number(v);
          if (Number.isFinite(n) && n > 0) cache.set(k, n);
        }
      }
    }
  }
} catch (e) {
  console.warn('[rwaBalanceCache] failed to hydrate from localStorage:', e);
}

const persist = () => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const obj: Record<string, number> = {};
    cache.forEach((v, k) => { if (v > 0) obj[k] = v; });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch (e) {
    console.warn('[rwaBalanceCache] failed to persist:', e);
  }
};

const key = (wallet: string | null | undefined, asset: string) =>
  `${(wallet || '').toLowerCase()}::${asset}`;

export function getCachedRwaBalance(wallet: string | null | undefined, asset: string): number {
  if (!wallet) return 0;
  return cache.get(key(wallet, asset)) ?? 0;
}

/** Cache a positive (or explicitly confirmed-zero) balance. */
export function setCachedRwaBalance(
  wallet: string | null | undefined,
  asset: string,
  balance: number,
  opts: { confirmedZero?: boolean } = {},
): void {
  if (!wallet) return;
  if (balance > 0) {
    cache.set(key(wallet, asset), balance);
    persist();
  } else if (opts.confirmedZero) {
    cache.delete(key(wallet, asset));
    persist();
  }
}

/** Force-clear (e.g., on successful full withdraw). */
export function clearCachedRwaBalance(wallet: string | null | undefined, asset: string): void {
  if (!wallet) return;
  cache.delete(key(wallet, asset));
  persist();
}
