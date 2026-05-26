/**
 * Cross-instance cache of last-known-good RWA balances.
 *
 * Each `useMapleSyrup()` / `useKaminoUsdc()` call has its own React state.
 * Without a shared cache, a newly mounted component instance starts at 0
 * and — if its first on-chain refresh hits an RPC blip — stays at 0,
 * making the position card disappear from the UI even though the user
 * still holds the position.
 *
 * Rules:
 *  - Only overwrite the cache with positive values, OR with an explicit
 *    confirmed-zero (after a successful resgate).
 *  - Reads return the last-known-good balance, never erasing it on transient
 *    failures.
 */

const cache = new Map<string, number>();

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
  if (balance > 0 || opts.confirmedZero) {
    cache.set(key(wallet, asset), balance);
  }
}

/** Force-clear (e.g., on successful full withdraw). */
export function clearCachedRwaBalance(wallet: string | null | undefined, asset: string): void {
  if (!wallet) return;
  cache.delete(key(wallet, asset));
}
