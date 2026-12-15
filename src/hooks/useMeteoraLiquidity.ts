import { useState, useEffect, useCallback, useRef } from 'react';
import { Transaction } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign, type SolanaSignOptions } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { withTimeoutFallback } from '@/utils/asyncTimeout';
import { subscribeToPortfolioUpdate } from '@/utils/portfolioEvents';
import { clearInvestedBrl } from '@/utils/investedBasis';
import { clearFirstSeen } from '@/utils/positionFirstSeen';
import { uiT } from '@/lib/i18n/messages';
import {
  getLiquidityPoolsSkeleton,
  fetchLiquidityPoolsIncremental,
  invalidateLiquidityPoolsInfoCache,
  addLiquidityToPool,
  removeLiquidityFromPool,
  getUserLiquidityPosition,
  getAllUserLiquidityPositionsOnchain,
  LiquidityPoolInfo,
  LiquidityPoolKey,
  LIQUIDITY_POOL_KEYS,
  LiquidityPositionValue,
} from '@/services/solana/meteoraLiquidity';

export interface UserLiquidityDeposit {
  pool: string;
  totalA: number;
  totalB: number;
  createdAt: string;
  /** Valor em reais informado no aporte (congelado). 0 quando não gravado. */
  investedBrl?: number;
}

const LEGACY_POOL_KEY_ALIASES: Record<string, LiquidityPoolKey> = {
  'BTC/USDC': 'Bitcoin/USDC',
  'BTC/SOL': 'Bitcoin/SOL',
  'WBTC/USDC': 'Bitcoin/USDC',
  'WBTC/SOL': 'Bitcoin/SOL',
  'ETH/USDC': 'Ethereum/USDC',
  'ETH/SOL': 'Ethereum/SOL',
  'WETH/USDC': 'Ethereum/USDC',
  'WETH/SOL': 'Ethereum/SOL',
};

const normalizeLiquidityPoolKey = (rawPool: string): LiquidityPoolKey | null => {
  const cleanPool = rawPool.replace(/^liq-/, '').trim();
  if ((LIQUIDITY_POOL_KEYS as string[]).includes(cleanPool)) {
    return cleanPool as LiquidityPoolKey;
  }

  return LEGACY_POOL_KEY_ALIASES[cleanPool] ?? null;
};

type LiquidityCache = {
  deposits: UserLiquidityDeposit[];
  onchain: Record<string, LiquidityPositionValue | null>;
};

const liquidityMemoryCache: Record<string, LiquidityCache> = {};
const LIQUIDITY_CACHE_EVENT = 'whaile-liquidity-cache-updated';

const hasPositionValue = (pos?: LiquidityPositionValue | null) =>
  !!pos && ((pos.totalTokenA ?? 0) > 0 || (pos.totalTokenB ?? 0) > 0 || (pos.feeA ?? 0) > 0 || (pos.feeB ?? 0) > 0);

const readLiquidityCache = (walletAddress: string | null): LiquidityCache | null => {
  if (!walletAddress || typeof window === 'undefined') return null;
  if (liquidityMemoryCache[walletAddress]) return liquidityMemoryCache[walletAddress];

  const key = `meteora-liq-cache:${walletAddress}`;
  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as LiquidityCache;
      if (Array.isArray(parsed?.deposits) || parsed?.onchain) {
        liquidityMemoryCache[walletAddress] = { deposits: parsed.deposits ?? [], onchain: parsed.onchain ?? {} };
        return liquidityMemoryCache[walletAddress];
      }
    } catch {}
  }
  return null;
};

const writeLiquidityCache = (walletAddress: string | null, deposits: UserLiquidityDeposit[], onchain: Record<string, LiquidityPositionValue | null>) => {
  if (!walletAddress || typeof window === 'undefined') return;
  const hasData = deposits.length > 0 || Object.values(onchain).some(hasPositionValue);
  if (!hasData) return;

  const cache: LiquidityCache = { deposits, onchain };
  const key = `meteora-liq-cache:${walletAddress}`;
  liquidityMemoryCache[walletAddress] = cache;
  try { window.localStorage.setItem(key, JSON.stringify(cache)); } catch {}
  try { window.sessionStorage.setItem(key, JSON.stringify(cache)); } catch {}
  window.dispatchEvent(new CustomEvent(LIQUIDITY_CACHE_EVENT, { detail: { address: walletAddress } }));
};

export const useMeteoraLiquidity = (signOptions?: SolanaSignOptions) => {
  const { address, isConnected } = useUnifiedWallet();
  const { signLegacyTx } = useSolanaSign(signOptions);
  const signForMeteora = useCallback(
    async (tx: Transaction) => signLegacyTx(tx, address ?? undefined),
    [signLegacyTx, address],
  );
  // Per-pool RPC calls are quick; bulk getProgramAccounts on Helius can take 15-30s.
  const REQUEST_TIMEOUT_MS = 12000;
  const BULK_DISCOVERY_TIMEOUT_MS = 60000;

  const initialCache = readLiquidityCache(address);

  const [pools, setPools] = useState<LiquidityPoolInfo[]>([]);
  const [userDeposits, setUserDeposits] = useState<UserLiquidityDeposit[]>(initialCache?.deposits ?? []);
  const [onChainPositions, setOnChainPositions] = useState<Record<string, LiquidityPositionValue | null>>(initialCache?.onchain ?? {});
  const [isLoading, setIsLoading] = useState(false);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [isDepositing, setIsDepositing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  // Preserve last-known-good values to prevent UI flicker during refresh
  const lastValidUserDepositsRef = useRef<UserLiquidityDeposit[]>(initialCache?.deposits ?? []);
  const lastValidOnChainPositionsRef = useRef<Record<string, LiquidityPositionValue | null>>(initialCache?.onchain ?? {});
  const discoveryRetryRef = useRef(0);
  const discoveryWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Pools just withdrawn — suppress re-hydration for 60s while on-chain close propagates.
  const recentlyWithdrawnRef = useRef<Map<string, number>>(new Map());
  // Assinatura do último resgate concluído — usada pelo fluxo do WhatsApp para
  // fechar a operação pendente e disparar o recibo.
  const lastWithdrawSignatureRef = useRef<string | null>(null);
  const RECENTLY_WITHDRAWN_TTL_MS = 60_000;
  const isRecentlyWithdrawn = useCallback((poolKey: string) => {
    const ts = recentlyWithdrawnRef.current.get(poolKey);
    if (!ts) return false;
    if (Date.now() - ts > RECENTLY_WITHDRAWN_TTL_MS) {
      recentlyWithdrawnRef.current.delete(poolKey);
      return false;
    }
    return true;
  }, []);
  // Hard ceiling — UI must never wait longer than this for the discovery spinner.
  const DISCOVERY_WATCHDOG_MS = 3500;

  const discoverPositionsWithFallback = useCallback(async (walletAddress: string) => {
    const runPerPoolFallback = async () => {
      const fallbackStart = performance.now();
      const fallbackDiscovered = await Promise.all(
        LIQUIDITY_POOL_KEYS.map(async (poolKey) => {
          const position = await withTimeoutFallback(
            getUserLiquidityPosition(walletAddress, poolKey),
            REQUEST_TIMEOUT_MS,
            null,
            `liquidity discovery fallback ${poolKey}`
          );

          if (!position || (position.totalTokenA <= 0 && position.totalTokenB <= 0 && (position.feeA ?? 0) <= 0 && (position.feeB ?? 0) <= 0)) {
            return null;
          }

          return {
            poolKey,
            poolAddress: '',
            totalTokenA: position.totalTokenA,
            totalTokenB: position.totalTokenB,
            feeA: position.feeA ?? 0,
            feeB: position.feeB ?? 0,
            outOfRange: position.outOfRange ?? false,
          };
        })
      );

      const filtered = fallbackDiscovered.filter(Boolean) as Array<{
        poolKey: LiquidityPoolKey;
        poolAddress: string;
        totalTokenA: number;
        totalTokenB: number;
        feeA: number;
        feeB: number;
        outOfRange?: boolean;
      }>;
      console.log(`[useMeteoraLiquidity] per-pool fallback: ${filtered.length} positions in ${Math.round(performance.now() - fallbackStart)}ms`);
      return filtered;
    };

    // Run bulk and per-pool discovery concurrently. Return as soon as either source
    // finds a position; if the first source returns empty, wait for the other one.
    // `reliable` = a varredura completa da carteira respondeu de verdade (sem
    // timeout/erro). Só nesse caso um resultado vazio significa "não há posição".
    const bulkStart = performance.now();
    const bulkPromise = withTimeoutFallback(
      getAllUserLiquidityPositionsOnchain(walletAddress).then((positions) => ({ positions, ok: true })),
      BULK_DISCOVERY_TIMEOUT_MS,
      { positions: [] as Awaited<ReturnType<typeof getAllUserLiquidityPositionsOnchain>>, ok: false },
      'all liquidity positions discovery'
    ).then((res) => {
      console.log(`[useMeteoraLiquidity] bulk discovery: ${res.positions.length} positions in ${Math.round(performance.now() - bulkStart)}ms (ok=${res.ok})`);
      return res;
    });
    const fallbackPromise = runPerPoolFallback();

    const [bulk, fallback] = await Promise.all([bulkPromise, fallbackPromise]);
    if (bulk.positions.length > 0) return { positions: bulk.positions, reliable: bulk.ok };
    if (fallback.length > 0) return { positions: fallback, reliable: bulk.ok };
    return { positions: [], reliable: bulk.ok };
  }, [BULK_DISCOVERY_TIMEOUT_MS, REQUEST_TIMEOUT_MS]);

  // Load pools info — incremental: skeleton first, per-pool RPC updates in parallel
  const loadPools = useCallback(async () => {
    try {
      setPools(getLiquidityPoolsSkeleton());
      await fetchLiquidityPoolsIncremental((pool) => {
        setPools((prev) => {
          const idx = prev.findIndex((p) => p.key === pool.key);
          if (idx === -1) return [...prev, pool];
          const next = [...prev];
          next[idx] = pool;
          return next;
        });
      });
    } catch (err) {
      console.error('[useMeteoraLiquidity] Error loading pools:', err);
    }
  }, []);

  // Load user deposits from Supabase + reconcile with on-chain discovery so existing
  // positions (created before this code shipped) appear automatically across all 7 pairs.
  const loadUserDeposits = useCallback(async () => {
    if (!address) {
      // Wallet address can be briefly null while Privy hydrates. Do not clear the
      // last known liquidity state here, otherwise Portfolio/Positions flicker to empty.
      setIsDiscovering(false);
      return;
    }

    // Watchdog: never let isDiscovering stay true longer than DISCOVERY_WATCHDOG_MS,
    // even if the underlying RPC promise is still in flight. The promise continues
    // in background and updates state when it eventually resolves.
    setIsDiscovering(true);
    if (discoveryWatchdogRef.current) clearTimeout(discoveryWatchdogRef.current);
    discoveryWatchdogRef.current = setTimeout(() => {
      console.warn('[useMeteoraLiquidity] discovery watchdog fired — releasing UI (preserving positions)');
      setIsDiscovering(false);
      // CRITICAL: never clear onChainPositions here. If state was somehow cleared
      // but the ref has data, restore it.
      const refData = lastValidOnChainPositionsRef.current;
      if (refData && Object.values(refData).some(hasPositionValue)) {
        setOnChainPositions((prev) => {
          const prevHas = Object.values(prev).some(hasPositionValue);
          if (prevHas) return prev;
          console.warn('[useMeteoraLiquidity] watchdog restored positions from ref');
          return { ...prev, ...refData };
        });
      }
      if (lastValidUserDepositsRef.current.length > 0) {
        setUserDeposits((prev) => (prev.length > 0 ? prev : lastValidUserDepositsRef.current));
      }
    }, DISCOVERY_WATCHDOG_MS);

    try {
      const supabasePromise = supabase
        .from('farming_deposits')
        .select('*')
        .eq('wallet_address', address)
        .like('pool', 'liq-%')
        .order('created_at', { ascending: false });
      const onchainPromise = discoverPositionsWithFallback(address);

      const supabaseSettled = await Promise.resolve(supabasePromise).then(
        (value) => ({ status: 'fulfilled' as const, value }),
        (reason) => ({ status: 'rejected' as const, reason }),
      );

      const supabaseData =
        supabaseSettled.status === 'fulfilled' && !supabaseSettled.value.error
          ? supabaseSettled.value.data ?? []
          : [];
      if (supabaseSettled.status === 'fulfilled' && supabaseSettled.value.error) {
        console.warn('[useMeteoraLiquidity] supabase select error (non-fatal):', supabaseSettled.value.error);
      }

      const aggregated: Record<string, UserLiquidityDeposit> = {};
      for (const d of supabaseData) {
        const poolKey = normalizeLiquidityPoolKey(d.pool);
        if (!poolKey) continue;
        if (!aggregated[poolKey]) {
          aggregated[poolKey] = { pool: poolKey, totalA: 0, totalB: 0, createdAt: d.created_at, investedBrl: 0 };
        }
        aggregated[poolKey].totalA += Number(d.amount_token_a);
        aggregated[poolKey].totalB += Number(d.amount_token_b);
        aggregated[poolKey].investedBrl =
          (aggregated[poolKey].investedBrl ?? 0) + Number((d as any).amount_brl || 0);
      }

      const dbDeposits = Object.values(aggregated);
      if (dbDeposits.length > 0) {
        setUserDeposits(dbDeposits);
        lastValidUserDepositsRef.current = dbDeposits;
        writeLiquidityCache(address, dbDeposits, lastValidOnChainPositionsRef.current);
      }

      const onchainSettled = await onchainPromise.then(
        (value) => ({ status: 'fulfilled' as const, value }),
        (reason) => ({ status: 'rejected' as const, reason }),
      );

      const onchainDiscovered =
        onchainSettled.status === 'fulfilled' ? onchainSettled.value.positions : [];
      // Leitura confiável da blockchain: vazio aqui significa mesmo "sem posição".
      const onchainReliable =
        onchainSettled.status === 'fulfilled' && onchainSettled.value.reliable;
      if (onchainSettled.status === 'rejected') {
        console.warn('[useMeteoraLiquidity] on-chain discovery rejected (non-fatal):', onchainSettled.reason);
      }

      const missing = onchainDiscovered.filter((p) => !aggregated[p.poolKey] && !isRecentlyWithdrawn(p.poolKey));
      for (const m of missing) {
        aggregated[m.poolKey] = {
          pool: m.poolKey,
          totalA: m.totalTokenA,
          totalB: m.totalTokenB,
          createdAt: new Date().toISOString(),
        };
        supabase
          .from('farming_deposits')
          .insert({
            wallet_address: address,
            pool: `liq-${m.poolKey}`,
            amount_token_a: m.totalTokenA,
            amount_token_b: m.totalTokenB,
            auto_compound: false,
          })
          .then(({ error }) => {
            if (error) console.warn('[useMeteoraLiquidity] hydrate insert failed (non-fatal):', error);
          });
      }

      // REVERSE RECONCILIATION: if on-chain discovery succeeded and a pool exists in
      // Supabase but NOT on-chain, the row is orphaned (e.g. previous withdraw never
      // got to delete it). Purge it now so the position truly disappears after reload.
      if (onchainReliable) {
        const onchainPoolKeys = new Set<string>(onchainDiscovered.map((p) => p.poolKey as string));
        const orphanKeys = Object.keys(aggregated).filter((k) => !onchainPoolKeys.has(k));
        for (const orphanKey of orphanKeys) {
          console.log('[useMeteoraLiquidity] purging orphan Supabase row:', orphanKey);
          delete aggregated[orphanKey];
          supabase
            .from('farming_deposits')
            .delete()
            .eq('wallet_address', address)
            .like('pool', `liq-${orphanKey}%`)
            .then(({ error }) => {
              if (error) console.warn('[useMeteoraLiquidity] orphan delete failed:', error);
            });
        }
      }

      // Drop any aggregated entries for pools the user just withdrew from — even if Supabase
      // still has stale rows, we don't want them re-appearing in the UI.
      for (const poolKey of Object.keys(aggregated)) {
        if (isRecentlyWithdrawn(poolKey)) {
          delete aggregated[poolKey];
        }
      }

      const discoveredMap: Record<string, LiquidityPositionValue | null> = {};
      for (const pos of onchainDiscovered) {
        if (isRecentlyWithdrawn(pos.poolKey)) {
          discoveredMap[pos.poolKey] = null;
          continue;
        }
        discoveredMap[pos.poolKey] = {
          totalTokenA: pos.totalTokenA,
          totalTokenB: pos.totalTokenB,
          feeA: pos.feeA,
          feeB: pos.feeB,
          outOfRange: pos.outOfRange ?? false,
        };
      }

      // Leitura confiável: pares sem posição na blockchain precisam ir a zero.
      // Sem isso, uma posição resgatada continuava aparecendo (valor antigo em cache).
      if (onchainReliable) {
        const discoveredKeys = new Set(onchainDiscovered.map((p) => p.poolKey as string));
        for (const poolKey of LIQUIDITY_POOL_KEYS) {
          if (!discoveredKeys.has(poolKey)) {
            discoveredMap[poolKey] = null;
            delete lastValidOnChainPositionsRef.current[poolKey];
            clearInvestedBrl(address, `liq:${poolKey}`);
          }
        }
      }

      setOnChainPositions((prev) => {
        const merged: Record<string, LiquidityPositionValue | null> = { ...prev, ...discoveredMap };
        // Force-clear recently withdrawn pools regardless of what came back.
        for (const poolKey of recentlyWithdrawnRef.current.keys()) {
          merged[poolKey] = null;
          delete lastValidOnChainPositionsRef.current[poolKey];
        }
        lastValidOnChainPositionsRef.current = { ...lastValidOnChainPositionsRef.current, ...discoveredMap };
        for (const poolKey of recentlyWithdrawnRef.current.keys()) {
          delete lastValidOnChainPositionsRef.current[poolKey];
        }
        return merged;
      });

      const finalDeposits = Object.values(aggregated);
      console.log('[useMeteoraLiquidity] setando userDeposits:', finalDeposits, 'onChainPositions:', discoveredMap, 'reliable:', onchainReliable);

      if (finalDeposits.length === 0 && !onchainReliable && lastValidUserDepositsRef.current.length > 0) {
        // Leitura não confiável (timeout/erro de RPC): preserva o último estado válido.
        console.warn('[useMeteoraLiquidity] discovery unreliable and empty, preserving last-valid deposits');
      } else {
        setUserDeposits(finalDeposits);
        lastValidUserDepositsRef.current = finalDeposits;
        if (finalDeposits.length > 0) {
          discoveryRetryRef.current = 0;
          // Persist to session cache so the next mount hydrates instantly.
          writeLiquidityCache(address, finalDeposits, { ...lastValidOnChainPositionsRef.current, ...discoveredMap });
        } else if (typeof window !== 'undefined') {
          // Nada na blockchain: limpa o cache para o resgate não "voltar" num reload.
          delete liquidityMemoryCache[address];
          const key = `meteora-liq-cache:${address}`;
          try { window.localStorage.removeItem(key); } catch { /* noop */ }
          try { window.sessionStorage.removeItem(key); } catch { /* noop */ }
        }
      }
    } catch (err) {
      console.error('[useMeteoraLiquidity] Error loading deposits (non-fatal):', err);
    } finally {
      if (discoveryWatchdogRef.current) {
        clearTimeout(discoveryWatchdogRef.current);
        discoveryWatchdogRef.current = null;
      }
      setIsDiscovering(false);
    }
  }, [address, discoverPositionsWithFallback, isRecentlyWithdrawn]);

  // Load on-chain position values
  const loadOnChainPositions = useCallback(async () => {
    if (!address) {
      // Avoid clearing a valid position during wallet hydration races.
      return;
    }

    const entries = await Promise.all(
      LIQUIDITY_POOL_KEYS.map(async (poolKey) => {
        if (isRecentlyWithdrawn(poolKey)) return [poolKey, null] as const;
        const hasDeposit = userDeposits.some((d) => d.pool === poolKey);
        if (!hasDeposit) return [poolKey, null] as const;
        try {
          const v = await withTimeoutFallback(
            getUserLiquidityPosition(address, poolKey),
            REQUEST_TIMEOUT_MS,
            null,
            `liquidity position ${poolKey}`
          );
          return [poolKey, v] as const;
        } catch {
          return [poolKey, null] as const;
        }
      })
    );
    setOnChainPositions((prev) => {
      const merged: Record<string, LiquidityPositionValue | null> = { ...prev };
      for (const [k, v] of entries) {
        const prevVal = prev[k];
        const prevHasValue =
          prevVal &&
          ((prevVal.totalTokenA ?? 0) > 0 ||
            (prevVal.totalTokenB ?? 0) > 0 ||
            (prevVal.feeA ?? 0) > 0 ||
            (prevVal.feeB ?? 0) > 0);
        const newHasValue =
          v &&
          ((v.totalTokenA ?? 0) > 0 ||
            (v.totalTokenB ?? 0) > 0 ||
            (v.feeA ?? 0) > 0 ||
            (v.feeB ?? 0) > 0);
        // Never overwrite a known-good value with null/zero (per-pool re-fetch can lose data)
        // EXCEPT when the pool was just withdrawn — then a null/zero is the desired state.
        if (isRecentlyWithdrawn(k)) {
          merged[k] = null;
        } else if (newHasValue || !prevHasValue) {
          merged[k] = v;
        }
      }
      lastValidOnChainPositionsRef.current = { ...lastValidOnChainPositionsRef.current, ...merged };
      for (const poolKey of recentlyWithdrawnRef.current.keys()) {
        delete lastValidOnChainPositionsRef.current[poolKey];
      }
      writeLiquidityCache(address, lastValidUserDepositsRef.current, lastValidOnChainPositionsRef.current);
      console.log('[useMeteoraLiquidity] onChainPositions merged:', merged);
      return merged;
    });
  }, [REQUEST_TIMEOUT_MS, address, userDeposits, isRecentlyWithdrawn]);

  // Load all data — non-blocking: skeleton renders immediately
  const loadData = useCallback(async () => {
    setIsLoading(false);
    await Promise.all([loadPools(), loadUserDeposits()]);
  }, [loadPools, loadUserDeposits]);

  const refreshData = useCallback(async () => {
    invalidateLiquidityPoolsInfoCache();
    await loadData();
  }, [loadData]);

  useEffect(() => {
    if (userDeposits.length > 0 && address) {
      loadOnChainPositions();
    }
  }, [userDeposits, address, loadOnChainPositions]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Refresh on any portfolio-updated event (swap/staking/liquidity/RWA/lending)
  useEffect(() => {
    if (!address) return;
    return subscribeToPortfolioUpdate(() => { void refreshData(); });
  }, [address, refreshData]);

  // Resgate confirmado em outra instância: esconde o card aqui também.
  useEffect(() => {
    if (!address) return;
    const onWithdrawn = (e: Event) => {
      const d = (e as CustomEvent<{ wallet: string; pool: string }>).detail;
      if (!d || d.wallet !== address) return;
      recentlyWithdrawnRef.current.set(d.pool as any, Date.now());
      setOnChainPositions((prev) => ({ ...prev, [d.pool]: null }));
      setUserDeposits((prev) => prev.filter((x) => x.pool !== d.pool));
    };
    window.addEventListener('liquidity-withdrawn', onWithdrawn);
    return () => window.removeEventListener('liquidity-withdrawn', onWithdrawn);
  }, [address]);

  useEffect(() => {
    if (!address) return;

    const hydrateFromCache = () => {
      const cached = readLiquidityCache(address);
      if (!cached) return;

      if (cached.deposits.length > 0) {
        lastValidUserDepositsRef.current = cached.deposits;
        setUserDeposits((prev) => (prev.length > 0 ? prev : cached.deposits));
      }

      if (Object.values(cached.onchain).some(hasPositionValue)) {
        lastValidOnChainPositionsRef.current = { ...lastValidOnChainPositionsRef.current, ...cached.onchain };
        setOnChainPositions((prev) => ({ ...cached.onchain, ...prev }));
      }
    };

    hydrateFromCache();
    window.addEventListener(LIQUIDITY_CACHE_EVENT, hydrateFromCache);
    return () => window.removeEventListener(LIQUIDITY_CACHE_EVENT, hydrateFromCache);
  }, [address]);

  // Deposit liquidity
  const deposit = useCallback(async (poolKey: LiquidityPoolKey, amountA: number, amountB: number) => {
    if (!address) {
      toast.error(uiT("meteora.toast.walletRetry"));
      return false;
    }

    setIsDepositing(true);
    try {
      const result = await addLiquidityToPool(signForMeteora, address, poolKey, amountA, amountB);
      if (!result.success) {
        toast.error(result.error || uiT("meteora.toast.depositFail"));
        return false;
      }

      // Save to Supabase with liq- prefix to distinguish from farming
      const { error } = await supabase
        .from('farming_deposits')
        .insert({
          wallet_address: address,
          pool: `liq-${poolKey}`,
          amount_token_a: amountA,
          amount_token_b: amountB,
          auto_compound: false,
        });

      if (error) throw error;

      toast.success(uiT("meteora.toast.depositSuccess"));
      await loadUserDeposits();
      return true;
    } catch (err: any) {
      console.error('[useMeteoraLiquidity] Deposit error:', err);
      toast.error(err?.message || uiT("meteora.toast.depositFail"), { duration: 8000 });
      return false;
    } finally {
      setIsDepositing(false);
    }
  }, [address, signForMeteora, loadUserDeposits]);

  // Withdraw liquidity
  const withdraw = useCallback(async (poolKey: LiquidityPoolKey) => {
    if (!address) {
      toast.error(uiT("meteora.toast.walletRetry"));
      return false;
    }

    setIsWithdrawing(true);
    // Mark this pool as recently withdrawn IMMEDIATELY so any concurrent discovery
    // (in flight or queued) won't re-hydrate it from on-chain stale state.
    recentlyWithdrawnRef.current.set(poolKey, Date.now());
    lastWithdrawSignatureRef.current = null;
    try {
      const result = await removeLiquidityFromPool(signForMeteora, address, poolKey);
      if (!result.success) {
        // Roll back the suppression so the user can retry without waiting 60s.
        recentlyWithdrawnRef.current.delete(poolKey);
        toast.error(result.error || uiT("meteora.toast.redeemFail"));
        return false;
      }
      lastWithdrawSignatureRef.current = result.txHash || null;

      // 1. UI update IMMEDIATELY — no awaits before this so the modal/cards refresh fast.
      setOnChainPositions((prev) => ({ ...prev, [poolKey]: null }));
      setUserDeposits((prev) => prev.filter((d) => d.pool !== poolKey));
      // Avisa as outras telas (Home, Posições) para sumirem com o card na hora.
      window.dispatchEvent(new CustomEvent('liquidity-withdrawn', { detail: { wallet: address, pool: poolKey } }));
      window.dispatchEvent(new CustomEvent('positions-updated', { detail: { source: 'liquidity-withdraw' } }));

      // 2. Clear last-valid caches for this pool so the position truly disappears.
      lastValidUserDepositsRef.current = lastValidUserDepositsRef.current.filter((d) => d.pool !== poolKey);
      delete lastValidOnChainPositionsRef.current[poolKey];
      // A base de custo congelada e a data de início pertencem à posição encerrada.
      // Sem limpar, a próxima posição no mesmo par herda o "investido" antigo.
      clearInvestedBrl(address, `liq:${poolKey}`);
      clearFirstSeen(address, `liq:${poolKey}`);
      if (address && typeof window !== 'undefined') {
        const nextDeposits = lastValidUserDepositsRef.current;
        const nextOnchain = { ...lastValidOnChainPositionsRef.current };
        const key = `meteora-liq-cache:${address}`;
        if (nextDeposits.length === 0 && !Object.values(nextOnchain).some(hasPositionValue)) {
          // Nothing left — purge cache entirely so a reload can't restore stale state.
          delete liquidityMemoryCache[address];
          try { window.localStorage.removeItem(key); } catch {}
          try { window.sessionStorage.removeItem(key); } catch {}
        } else {
          liquidityMemoryCache[address] = { deposits: nextDeposits, onchain: nextOnchain };
          try { window.localStorage.setItem(key, JSON.stringify(liquidityMemoryCache[address])); } catch {}
          try { window.sessionStorage.setItem(key, JSON.stringify(liquidityMemoryCache[address])); } catch {}
        }
      }

      // 3. CRITICAL: delete from Supabase synchronously BEFORE returning so the row
      // can never survive a page reload. Use .like() to also catch any historical
      // duplicate rows for the same pool. If this fails we still consider the
      // withdraw a success on-chain, but log loudly so we can detect orphans.
      const walletForBg = address;
      try {
        const { error: delErr } = await supabase
          .from('farming_deposits')
          .delete()
          .eq('wallet_address', walletForBg)
          .or(`pool.like.liq-${poolKey}%,pool.eq.${poolKey}`);
        if (delErr) {
          console.error('[useMeteoraLiquidity] Supabase delete failed:', delErr);
        }
      } catch (delErr) {
        console.error('[useMeteoraLiquidity] Supabase delete threw:', delErr);
      }

      toast.success(uiT("meteora.toast.liquidityRedeemed"), { duration: 7000 });

      // 4. Background re-discovery to confirm on-chain state. Delayed so the close has time to propagate.
      void (async () => {
        await new Promise((r) => setTimeout(r, 8_000));
        try {
          await loadUserDeposits();
        } catch (refetchErr) {
          console.warn('[useMeteoraLiquidity] post-withdraw refetch failed:', refetchErr);
        }
      })();

      return true;
    } catch (err: any) {
      console.error('[useMeteoraLiquidity] Withdraw error:', err);
      toast.error(err?.message || uiT("meteora.toast.redeemFail"), { duration: 8000 });
      return false;
    } finally {
      setIsWithdrawing(false);
    }
  }, [address, signForMeteora, loadUserDeposits]);

  // Get deposit info for a specific pool
  const getPoolDeposit = useCallback((poolKey: string) => {
    return userDeposits.find(d => d.pool === poolKey) || null;
  }, [userDeposits]);

  /**
   * Libera a supressão pós-resgate. Necessário ao recentralizar a faixa: o
   * usuário resgata e deposita de novo em menos de 60s, e sem isso a posição
   * nova ficaria invisível (ou o card mostraria o estado antigo).
   */
  const clearRecentlyWithdrawn = useCallback((poolKey: string) => {
    recentlyWithdrawnRef.current.delete(poolKey);
  }, []);

  return {
    pools,
    userDeposits,
    onChainPositions,
    isLoading,
    isDiscovering,
    isDepositing,
    isWithdrawing,
    deposit,
    withdraw,
    getPoolDeposit,
    refreshData,
    isRecentlyWithdrawn,
    clearRecentlyWithdrawn,
    getLastWithdrawSignature: () => lastWithdrawSignatureRef.current,
  };
};
