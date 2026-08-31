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

//
// Cross-instance pub/sub para atualização imediata de saldo RWA.
// Cada hook (useOndoUsdyDR, useMapleSyrup, useKaminoUsdc, useProtectedRwa)
// é instanciado em vários lugares (RwaSection, Posicoes, usePositionsSnapshot,
// RealYieldBlock). Sem esse canal, uma instância que executou a operação
// atualiza só o próprio state; as outras dependem do `portfolio-updated`
// com coalesce de 2500ms + refresh RPC/DB, o que faz os cards demorarem
// a aparecer/sumir. Aqui propagamos a mudança em <16ms.
//

export interface RwaBalanceChangedDetail {
  wallet: string;
  asset: string;
  balance: number;
}

const EVENT_NAME = 'rwa-balance-changed';

/** Emite mudança imediata de saldo + atualiza o cache persistente. */
export function emitRwaBalanceChanged(
  wallet: string | null | undefined,
  asset: string,
  balance: number,
): void {
  if (!wallet || typeof window === 'undefined') return;
  if (balance > 0) {
    setCachedRwaBalance(wallet, asset, balance);
  } else {
    clearCachedRwaBalance(wallet, asset);
  }
  const detail: RwaBalanceChangedDetail = { wallet, asset, balance };
  window.dispatchEvent(new CustomEvent<RwaBalanceChangedDetail>(EVENT_NAME, { detail }));
}

/**
 * Inscreve um handler filtrado por asset. Retorna função de unsubscribe.
 * O handler recebe o novo `balance` já validado (número finito).
 */
export function subscribeRwaBalanceChanged(
  asset: string,
  handler: (detail: RwaBalanceChangedDetail) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (e: Event) => {
    const detail = (e as CustomEvent<RwaBalanceChangedDetail>).detail;
    if (!detail || detail.asset !== asset) return;
    if (!Number.isFinite(detail.balance)) return;
    handler(detail);
  };
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}


//
// Guarda pós-resgate.
//
// Logo após um resgate, a leitura on-chain (Helius) ainda pode devolver o
// saldo antigo por alguns segundos. Como o refresh roda imediatamente depois
// da operação, esse saldo fantasma recriava o card da posição, que só sumia
// ao recarregar a página. Enquanto a guarda estiver ativa, tratamos qualquer
// saldo positivo como 0; a guarda cai sozinha quando a rede confirma o zero
// ou depois de GUARD_TTL_MS.
//

const GUARD_TTL_MS = 3 * 60 * 1000;
const DUST = 1e-9;
const redeemGuard = new Map<string, number>();

/** Marca a posição como resgatada agora. */
export function markRwaRedeemed(wallet: string | null | undefined, asset: string): void {
  if (!wallet) return;
  redeemGuard.set(key(wallet, asset), Date.now());
}

/** Limpa a guarda (ex.: novo aporte no mesmo produto). */
export function clearRwaRedeemGuard(wallet: string | null | undefined, asset: string): void {
  if (!wallet) return;
  redeemGuard.delete(key(wallet, asset));
}

/**
 * Aplica a guarda a uma leitura on-chain. `null` (falha de RPC) passa direto.
 */
export function guardOnchainAfterRedeem(
  wallet: string | null | undefined,
  asset: string,
  onchain: number | null,
): number | null {
  if (!wallet || onchain === null) return onchain;
  const at = redeemGuard.get(key(wallet, asset));
  if (!at) return onchain;
  if (Date.now() - at > GUARD_TTL_MS) {
    redeemGuard.delete(key(wallet, asset));
    return onchain;
  }
  if (onchain <= DUST) {
    redeemGuard.delete(key(wallet, asset));
    return 0;
  }
  console.log('[rwaBalanceCache] saldo on-chain ignorado (resgate recente):', asset, onchain);
  return 0;
}

/** true enquanto a posição estiver dentro da janela de resgate recente. */
export function isRwaRedeemGuardActive(wallet: string | null | undefined, asset: string): boolean {
  if (!wallet) return false;
  const at = redeemGuard.get(key(wallet, asset));
  if (!at) return false;
  if (Date.now() - at > GUARD_TTL_MS) {
    redeemGuard.delete(key(wallet, asset));
    return false;
  }
  return true;
}
