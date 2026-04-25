import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { VersionedTransaction } from "@solana/web3.js";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useSolanaSign } from "@/hooks/useSolanaSign";
import { useSolanaStaking } from "@/hooks/useSolanaStaking";
import { useMeteoraFarming } from "@/hooks/useMeteoraFarming";
import { useMeteoraLiquidity } from "@/hooks/useMeteoraLiquidity";
import { useUSDYBalance } from "@/hooks/useUSDYBalance";
import { useKaminoLending } from "@/hooks/useKaminoLending";
import { useMarginfiLending } from "@/hooks/useMarginfiLending";
import { useMeteoraVault } from "@/hooks/useMeteoraVault";
import { useMapleLending } from "@/hooks/useMapleLending";
import { supabase } from "@/integrations/supabase/client";
import { withTimeoutFallback } from "@/utils/asyncTimeout";

export interface EarnSummary {
  totalInvestedUsd: number;
  totalCurrentUsd: number;
  totalYieldUsd: number;
  totalDailyUsd: number;
  liquidityCurrentUsd: number;
  farmingCurrentUsd: number;
}

export interface StakingPositionItem {
  id: string;
  category: "staking";
  type: "classic" | "premium";
  title: string;
  depositedSol: number;
  currentSolEquivalent: number;
  tokenBalance: number;
  depositDate: string | null;
  apyPercent: number;
}

export interface FarmingPositionItem {
  id: string;
  category: "farming";
  poolKey: string;
  tokenASymbol: string;
  tokenBSymbol: string;
  depositedA: number;
  depositedB: number;
  earnings: { tokenA: number; tokenB: number } | null;
  depositDate: string | null;
  lastCompoundAt: string | null;
  autoCompound: boolean;
  estimatedApy: number;
}

export interface LiquidityPositionItem {
  id: string;
  category: "liquidity";
  poolKey: string;
  tokenASymbol: string;
  tokenBSymbol: string;
  depositedA: number;
  depositedB: number;
  currentA: number;
  currentB: number;
  earningsA: number;
  earningsB: number;
  depositDate: string | null;
  estimatedApy: number;
}

export interface RwaPositionItem {
  id: string;
  category: "rwa";
  asset: string;
  title: string;
  investedUsdc: number;
  currentBalance: number;
  apyPercent: number;
  balanceLabel: string;
  depositDate: string | null;
}

export interface ProtectedPositionItem {
  id: string;
  category: "rwa";
  type: "protected";
  protectedInvested: number;
  protectedBalance: number;
  yieldInvested: number;
  yieldBalance: number;
  depositDate: string | null;
}

interface StakingSnapshot {
  classicDeposited: number;
  classicDate: string | null;
  premiumDeposited: number;
  premiumDate: string | null;
}

interface RwaHistoryItem {
  asset: string;
  totalUsdc: number;
  firstDate: string | null;
}

const EPS = 1e-6;

const EMPTY_STAKING_SNAPSHOT: StakingSnapshot = {
  classicDeposited: 0,
  classicDate: null,
  premiumDeposited: 0,
  premiumDate: null,
};

const hasStakingSnapshotValue = (snapshot: StakingSnapshot) =>
  snapshot.classicDeposited > EPS || snapshot.premiumDeposited > EPS;

const emptySupabaseResponse = <T,>() => ({
  data: [] as T[],
  error: null,
  count: null,
  status: 200,
  statusText: "timeout-fallback",
});

const STAKING_FALLBACK_APY = {
  classic: 7,
  premium: 8,
} as const;

const RWA_CONFIG: Record<string, { title: string; apyPercent: number; balanceLabel: string }> = {
  USDY: { title: "Títulos do Governo Americano", apyPercent: 5, balanceLabel: "USDC equivalente" },
  "MAPLE-SYRUPUSDC": { title: "Financie o Mundo", apyPercent: 6.5, balanceLabel: "USDC equivalente" },
  "KAMINO-USDC": { title: "Dólar Todo Dia", apyPercent: 10, balanceLabel: "USDC" },
  "MARGINFI-USDC": { title: "Dólar com Proteção", apyPercent: 10, balanceLabel: "USDC" },
  "METEORA-VAULT-USDC": { title: "Dólar no Piloto Automático", apyPercent: 8, balanceLabel: "USDC" },
};

const tokenUsdValue = (symbol: string, amount: number, solPrice: number) => {
  if (symbol === "SOL") return amount * solPrice;
  return amount;
};

export const useEarnPositions = () => {
  const { isAuthenticated, walletAddress, refreshBalance } = useUnifiedWallet();
  const { rate } = useUsdBrlRate();
  const { signVersionedTx, signAndSendVersionedTx } = useSolanaSign();
  const solFallback = 180;
  const [solPrice, setSolPrice] = useState(solFallback);
  const HISTORY_TIMEOUT_MS = 8000;

  const signForStaking = useCallback(
    async (tx: VersionedTransaction) => signVersionedTx(tx, walletAddress ?? undefined),
    [signVersionedTx, walletAddress],
  );

  const signAndSendForStaking = useCallback(
    async (tx: VersionedTransaction) => signAndSendVersionedTx(tx, walletAddress ?? undefined),
    [signAndSendVersionedTx, walletAddress],
  );

  const staking = useSolanaStaking(walletAddress, signForStaking, signAndSendForStaking);
  const farming = useMeteoraFarming();
  const liquidity = useMeteoraLiquidity();
  const usdy = useUSDYBalance();
  const kamino = useKaminoLending();
  const marginfi = useMarginfiLending();
  const meteoraVault = useMeteoraVault();
  const maple = useMapleLending();

  const [stakingSnapshot, setStakingSnapshot] = useState<StakingSnapshot>(EMPTY_STAKING_SNAPSHOT);

  const [rwaHistory, setRwaHistory] = useState<RwaHistoryItem[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const lastValidStakingSnapshotRef = useRef<StakingSnapshot | null>(null);
  const lastValidStakingPositionsRef = useRef<StakingPositionItem[]>([]);
  const lastValidLiquidityPositionsRef = useRef<LiquidityPositionItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://ugbpfywxmeiiouwjoowz.supabase.co";
    const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    const loadPrice = async () => {
      try {
        const res = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd");
        const data = await res.json();
        if (!cancelled && data?.solana?.usd) {
          setSolPrice(data.solana.usd);
          return;
        }
      } catch {}

      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/jupiter-proxy`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            endpoint: "quote",
            params: {
              inputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
              outputMint: "So11111111111111111111111111111111111111112",
              amount: "1000000",
              slippageBps: 50,
            },
          }),
        });
        const quote = await res.json();
        const outAmount = Number(quote?.outAmount || 0);
        if (!cancelled) setSolPrice(outAmount > 0 ? 1_000_000_000 / outAmount : solFallback);
      } catch {
        if (!cancelled) setSolPrice(solFallback);
      }
    };

    loadPrice();
    return () => {
      cancelled = true;
    };
  }, [solFallback]);

  useEffect(() => {
    if (!walletAddress) {
      setIsHistoryLoading(false);
      return;
    }

    let cancelled = false;

    const loadHistory = async () => {
      setIsHistoryLoading(true);
      const stakingHistoryPromise = supabase
        .from("staking_positions")
        .select("type, total_deposited_sol, first_deposit_at")
        .eq("wallet_address", walletAddress);
      const rwaHistoryPromise = supabase
        .from("rwa_investments")
        .select("asset, amount_usdc, created_at")
        .eq("wallet_address", walletAddress)
        .order("created_at", { ascending: true });

      const [stakingSettled, rwaSettled] = await Promise.allSettled([
        withTimeoutFallback(
          Promise.resolve(stakingHistoryPromise),
          HISTORY_TIMEOUT_MS,
          emptySupabaseResponse<{ type: string; total_deposited_sol: number; first_deposit_at: string | null }>(),
          "earn staking history"
        ),
        withTimeoutFallback(
          Promise.resolve(rwaHistoryPromise),
          HISTORY_TIMEOUT_MS,
          emptySupabaseResponse<{ asset: string; amount_usdc: number; created_at: string }>(),
          "earn rwa history"
        ),
      ]);

      const stakingResult = stakingSettled.status === "fulfilled" ? stakingSettled.value : null;
      const rwaResult = rwaSettled.status === "fulfilled" ? rwaSettled.value : null;
      const stakingTimedOut = !stakingResult || stakingResult.statusText === "timeout-fallback";
      const rwaTimedOut = !rwaResult || rwaResult.statusText === "timeout-fallback";

      if (!cancelled) {
        const nextSnapshot: StakingSnapshot = { ...EMPTY_STAKING_SNAPSHOT };

        for (const row of stakingResult?.data ?? []) {
          if (row.type === "classic") {
            nextSnapshot.classicDeposited = Number(row.total_deposited_sol || 0);
            nextSnapshot.classicDate = row.first_deposit_at;
          }
          if (row.type === "premium") {
            nextSnapshot.premiumDeposited = Number(row.total_deposited_sol || 0);
            nextSnapshot.premiumDate = row.first_deposit_at;
          }
        }

        let ledgerTimedOut = false;
        if (!nextSnapshot.classicDeposited || !nextSnapshot.premiumDeposited) {
          const ledger = await withTimeoutFallback(
            Promise.resolve(
              supabase
                .from("staking_deposits")
                .select("type, amount_sol, created_at")
                .eq("wallet_address", walletAddress)
                .order("created_at", { ascending: true })
            ),
            HISTORY_TIMEOUT_MS,
            emptySupabaseResponse<{ type: string; amount_sol: number; created_at: string }>(),
            "earn staking ledger"
          );

          ledgerTimedOut = ledger.statusText === "timeout-fallback";
          for (const row of ledgerTimedOut ? [] : ledger.data ?? []) {
            if (row.type === "classic") {
              nextSnapshot.classicDeposited += Number(row.amount_sol || 0);
              if (!nextSnapshot.classicDate) nextSnapshot.classicDate = row.created_at;
            }
            if (row.type === "premium") {
              nextSnapshot.premiumDeposited += Number(row.amount_sol || 0);
              if (!nextSnapshot.premiumDate) nextSnapshot.premiumDate = row.created_at;
            }
          }
        }

        const sanitizedSnapshot = {
          classicDeposited: Math.max(0, nextSnapshot.classicDeposited),
          classicDate: nextSnapshot.classicDate,
          premiumDeposited: Math.max(0, nextSnapshot.premiumDeposited),
          premiumDate: nextSnapshot.premiumDate,
        };

        if ((!stakingTimedOut && !ledgerTimedOut) || hasStakingSnapshotValue(sanitizedSnapshot)) {
          setStakingSnapshot((previous) => {
            const preservePrevious =
              !hasStakingSnapshotValue(sanitizedSnapshot) &&
              hasStakingSnapshotValue(previous) &&
              (staking.isLoading || staking.classicBalance > EPS || staking.premiumBalance > EPS);

            const next = preservePrevious ? previous : sanitizedSnapshot;
            if (hasStakingSnapshotValue(next)) lastValidStakingSnapshotRef.current = next;
            return next;
          });
        }

        const map = new Map<string, RwaHistoryItem>();
        for (const row of rwaTimedOut ? [] : rwaResult?.data ?? []) {
          const current = map.get(row.asset) ?? { asset: row.asset, totalUsdc: 0, firstDate: row.created_at };
          current.totalUsdc += Number(row.amount_usdc || 0);
          if (!current.firstDate) current.firstDate = row.created_at;
          map.set(row.asset, current);
        }
        if (!rwaTimedOut) setRwaHistory(Array.from(map.values()));
        setIsHistoryLoading(false);
      }
    };

    loadHistory();
    const interval = window.setInterval(loadHistory, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [HISTORY_TIMEOUT_MS, walletAddress]);

  useEffect(() => {
    if (!isAuthenticated || !walletAddress) return;

    const syncRows = async () => {
      const updates = [
        { type: "classic", current: staking.classicSolEquivalent, deposited: stakingSnapshot.classicDeposited },
        { type: "premium", current: staking.premiumSolEquivalent, deposited: stakingSnapshot.premiumDeposited },
      ].filter((item) => item.current > 0 && item.deposited <= 0);

      if (updates.length === 0) return;

      await Promise.all(
        updates.map(({ type, current }) =>
          supabase.from("staking_positions").upsert({
            wallet_address: walletAddress,
            type,
            total_deposited_sol: current,
            first_deposit_at: new Date().toISOString(),
            last_updated_at: new Date().toISOString(),
            source: "retroactive_sync",
          })
        )
      );
    };

    syncRows();
  }, [isAuthenticated, walletAddress, staking.classicSolEquivalent, staking.premiumSolEquivalent, stakingSnapshot.classicDeposited, stakingSnapshot.premiumDeposited]);

  const stakingPositions = useMemo<StakingPositionItem[]>(() => {
    const items: StakingPositionItem[] = [];
    const effectiveSnapshot = hasStakingSnapshotValue(stakingSnapshot)
      ? stakingSnapshot
      : lastValidStakingSnapshotRef.current ?? stakingSnapshot;

    const classicActive =
      staking.classicBalance > EPS ||
      staking.classicSolEquivalent > EPS ||
      effectiveSnapshot.classicDeposited > EPS;

    if (classicActive) {
      items.push({
        id: "staking-classic",
        category: "staking",
        type: "classic",
        title: "Rendimento Clássico",
        depositedSol: Math.max(effectiveSnapshot.classicDeposited, staking.classicSolEquivalent),
        currentSolEquivalent: staking.classicSolEquivalent,
        tokenBalance: staking.classicBalance,
        depositDate: effectiveSnapshot.classicDate,
        apyPercent: STAKING_FALLBACK_APY.classic,
      });
    }

    const premiumActive =
      staking.premiumBalance > EPS ||
      staking.premiumSolEquivalent > EPS ||
      effectiveSnapshot.premiumDeposited > EPS;

    if (premiumActive) {
      items.push({
        id: "staking-premium",
        category: "staking",
        type: "premium",
        title: "Rendimento Premium",
        depositedSol: Math.max(effectiveSnapshot.premiumDeposited, staking.premiumSolEquivalent),
        currentSolEquivalent: staking.premiumSolEquivalent,
        tokenBalance: staking.premiumBalance,
        depositDate: effectiveSnapshot.premiumDate,
        apyPercent: STAKING_FALLBACK_APY.premium,
      });
    }

    if (items.length > 0) {
      lastValidStakingPositionsRef.current = items;
      return items;
    }

    return staking.isLoading || isHistoryLoading ? lastValidStakingPositionsRef.current : items;
  }, [isHistoryLoading, staking.classicBalance, staking.classicSolEquivalent, staking.isLoading, staking.premiumBalance, staking.premiumSolEquivalent, stakingSnapshot]);

  const farmingPositions = useMemo<FarmingPositionItem[]>(() => {
    const uniquePools = [...new Set(farming.userDeposits.filter((deposit) => !deposit.pool.startsWith("liq-")).map((deposit) => deposit.pool))];

    return uniquePools
      .map((poolKey) => {
        const aggregated = farming.getPoolDeposit(poolKey);
        if (!aggregated || (aggregated.totalA <= 0 && aggregated.totalB <= 0)) return null;

        const poolInfo = farming.pools.find((pool) => pool.key === poolKey);
        const firstDeposit = farming.userDeposits
          .filter((deposit) => deposit.pool === poolKey)
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())[0];

        const [tokenASymbol, tokenBSymbol] = poolKey.split("/");
        const earnings = farming.poolEarnings[poolKey] ?? null;

        return {
          id: `farming-${poolKey}`,
          category: "farming",
          poolKey,
          tokenASymbol,
          tokenBSymbol,
          depositedA: aggregated.totalA,
          depositedB: aggregated.totalB,
          earnings: earnings
            ? { tokenA: earnings.tokenA ?? 0, tokenB: earnings.tokenB ?? 0 }
            : null,
          depositDate: firstDeposit?.createdAt ?? null,
          lastCompoundAt: aggregated.lastCompoundAt,
          autoCompound: farming.autoCompoundSettings[poolKey] ?? false,
          estimatedApy: poolInfo?.estimatedApy ?? 15,
        } satisfies FarmingPositionItem;
      })
      .filter(Boolean) as FarmingPositionItem[];
  }, [farming.autoCompoundSettings, farming.getPoolDeposit, farming.poolEarnings, farming.pools, farming.userDeposits]);

  const liquidityPositions = useMemo<LiquidityPositionItem[]>(() => {
    const fromDeposits = liquidity.userDeposits
      .map((deposit) => {
        const current = liquidity.onChainPositions[deposit.pool];
        const poolInfo = liquidity.pools.find((pool) => pool.key === deposit.pool);
        const currentA = current?.totalTokenA ?? deposit.totalA;
        const currentB = current?.totalTokenB ?? deposit.totalB;
        const earningsA = Math.max(0, currentA - deposit.totalA);
        const earningsB = Math.max(0, currentB - deposit.totalB);

        if (currentA <= 0 && currentB <= 0 && deposit.totalA <= 0 && deposit.totalB <= 0) return null;

        return {
          id: `liquidity-${deposit.pool}`,
          category: "liquidity",
          poolKey: deposit.pool,
          tokenASymbol: poolInfo?.tokenA.symbol ?? deposit.pool.split("/")[0],
          tokenBSymbol: poolInfo?.tokenB.symbol ?? deposit.pool.split("/")[1],
          depositedA: deposit.totalA,
          depositedB: deposit.totalB,
          currentA,
          currentB,
          earningsA,
          earningsB,
          depositDate: deposit.createdAt,
          estimatedApy: poolInfo?.estimatedApy ?? 12,
        } satisfies LiquidityPositionItem;
      })
      .filter(Boolean) as LiquidityPositionItem[];

    if (fromDeposits.length > 0) {
      lastValidLiquidityPositionsRef.current = fromDeposits;
      return fromDeposits;
    }

    // Fallback: se userDeposits estiver vazio (Supabase sem cost basis e/ou descoberta on-chain
    // ainda não chegou via aggregated), renderizar direto a partir de onChainPositions.
    // Garante que QUALQUER posição on-chain detectada apareça na UI.
    const fromOnchain = Object.entries(liquidity.onChainPositions)
      .filter(([, pos]) => pos && ((pos.totalTokenA ?? 0) > 0 || (pos.totalTokenB ?? 0) > 0 || (pos.feeA ?? 0) > 0 || (pos.feeB ?? 0) > 0))
      .map(([poolKey, pos]) => {
        const poolInfo = liquidity.pools.find((p) => p.key === poolKey);
        return {
          id: `liquidity-${poolKey}`,
          category: "liquidity",
          poolKey,
          tokenASymbol: poolInfo?.tokenA.symbol ?? poolKey.split("/")[0],
          tokenBSymbol: poolInfo?.tokenB.symbol ?? poolKey.split("/")[1],
          depositedA: pos!.totalTokenA,
          depositedB: pos!.totalTokenB,
          currentA: pos!.totalTokenA,
          currentB: pos!.totalTokenB,
          earningsA: pos!.feeA ?? 0,
          earningsB: pos!.feeB ?? 0,
          depositDate: null,
          estimatedApy: poolInfo?.estimatedApy ?? 12,
        } satisfies LiquidityPositionItem;
      });

    if (fromOnchain.length > 0) {
      lastValidLiquidityPositionsRef.current = fromOnchain;
      return fromOnchain;
    }

    // Both sources empty. Preserve last-valid list unless the liquidity hook explicitly
    // marked positions as null (withdraw/closed). This prevents the Portfolio/Positions
    // cards from disappearing after a slow or empty transient discovery response.
    const explicitEmptyAfterWithdraw =
      liquidity.userDeposits.length === 0 &&
      Object.values(liquidity.onChainPositions).some((pos) => pos === null);
    if (!explicitEmptyAfterWithdraw && lastValidLiquidityPositionsRef.current.length > 0) {
      return lastValidLiquidityPositionsRef.current;
    }
    return fromOnchain;
  }, [liquidity.isDiscovering, liquidity.onChainPositions, liquidity.pools, liquidity.userDeposits]);

  const rwaPositions = useMemo<RwaPositionItem[]>(() => {
    const balanceByAsset = {
      USDY: usdy.balance,
      "MAPLE-SYRUPUSDC": maple.balance,
      "KAMINO-USDC": kamino.balance,
      "MARGINFI-USDC": marginfi.balance,
      "METEORA-VAULT-USDC": meteoraVault.balance,
    };

    return Object.entries(RWA_CONFIG)
      .map(([asset, config]) => {
        const history = rwaHistory.find((item) => item.asset === asset);
        const investedUsdc = history?.totalUsdc ?? 0;
        const currentBalance = balanceByAsset[asset as keyof typeof balanceByAsset] ?? 0;
        if (investedUsdc <= 0 && currentBalance <= 0) return null;

        return {
          id: `rwa-${asset}`,
          category: "rwa",
          asset,
          title: config.title,
          investedUsdc,
          currentBalance,
          apyPercent: config.apyPercent,
          balanceLabel: config.balanceLabel,
          depositDate: history?.firstDate ?? null,
        } satisfies RwaPositionItem;
      })
      .filter(Boolean) as RwaPositionItem[];
  }, [kamino.balance, maple.balance, marginfi.balance, meteoraVault.balance, rwaHistory, usdy.balance]);

  const protectedPosition = useMemo<ProtectedPositionItem | null>(() => {
    const protectedOndo = rwaHistory.find((item) => item.asset === "PROTECTED-ONDO");
    const protectedMeteora = rwaHistory.find((item) => item.asset === "PROTECTED-METEORA");
    if (!protectedOndo && !protectedMeteora) return null;

    return {
      id: "rwa-protected",
      category: "rwa",
      type: "protected",
      protectedInvested: protectedOndo?.totalUsdc ?? 0,
      protectedBalance: protectedOndo?.totalUsdc ?? 0,
      yieldInvested: protectedMeteora?.totalUsdc ?? 0,
      yieldBalance: protectedMeteora?.totalUsdc ?? 0,
      depositDate: protectedOndo?.firstDate ?? protectedMeteora?.firstDate ?? null,
    };
  }, [rwaHistory]);

  const summary = useMemo<EarnSummary>(() => {
    const stakingInvestedUsd = stakingPositions.reduce((sum, item) => sum + item.depositedSol * solPrice, 0);
    const stakingCurrentUsd = stakingPositions.reduce((sum, item) => sum + item.currentSolEquivalent * solPrice, 0);
    const stakingDailyUsd = stakingPositions.reduce((sum, item) => sum + item.currentSolEquivalent * solPrice * (item.apyPercent / 100) / 365, 0);

    const farmingInvestedUsd = farmingPositions.reduce(
      (sum, item) => sum + tokenUsdValue(item.tokenASymbol, item.depositedA, solPrice) + tokenUsdValue(item.tokenBSymbol, item.depositedB, solPrice),
      0,
    );
    const farmingCurrentUsd = farmingPositions.reduce(
      (sum, item) => sum + tokenUsdValue(item.tokenASymbol, item.depositedA + (item.earnings?.tokenA ?? 0), solPrice) + tokenUsdValue(item.tokenBSymbol, item.depositedB + (item.earnings?.tokenB ?? 0), solPrice),
      0,
    );
    const farmingDailyUsd = farmingPositions.reduce(
      (sum, item) => sum + (tokenUsdValue(item.tokenASymbol, item.depositedA, solPrice) + tokenUsdValue(item.tokenBSymbol, item.depositedB, solPrice)) * (item.estimatedApy / 100) / 365,
      0,
    );

    const liquidityInvestedUsd = liquidityPositions.reduce(
      (sum, item) => sum + tokenUsdValue(item.tokenASymbol, item.depositedA, solPrice) + tokenUsdValue(item.tokenBSymbol, item.depositedB, solPrice),
      0,
    );
    const liquidityCurrentUsd = liquidityPositions.reduce(
      (sum, item) => sum + tokenUsdValue(item.tokenASymbol, item.currentA, solPrice) + tokenUsdValue(item.tokenBSymbol, item.currentB, solPrice),
      0,
    );
    const liquidityDailyUsd = liquidityPositions.reduce(
      (sum, item) => sum + (tokenUsdValue(item.tokenASymbol, item.currentA, solPrice) + tokenUsdValue(item.tokenBSymbol, item.currentB, solPrice)) * (item.estimatedApy / 100) / 365,
      0,
    );

    const rwaInvestedUsd = rwaPositions.reduce((sum, item) => sum + item.investedUsdc, 0) + (protectedPosition?.protectedInvested ?? 0) + (protectedPosition?.yieldInvested ?? 0);
    const rwaCurrentUsd = rwaPositions.reduce((sum, item) => sum + item.currentBalance, 0) + (protectedPosition?.protectedBalance ?? 0) + (protectedPosition?.yieldBalance ?? 0);
    const rwaDailyUsd = rwaPositions.reduce((sum, item) => sum + item.currentBalance * (item.apyPercent / 100) / 365, 0);

    const totalInvestedUsd = stakingInvestedUsd + farmingInvestedUsd + liquidityInvestedUsd + rwaInvestedUsd;
    const totalCurrentUsd = stakingCurrentUsd + farmingCurrentUsd + liquidityCurrentUsd + rwaCurrentUsd;
    const totalDailyUsd = stakingDailyUsd + farmingDailyUsd + liquidityDailyUsd + rwaDailyUsd;

    return {
      totalInvestedUsd,
      totalCurrentUsd,
      totalYieldUsd: Math.max(0, totalCurrentUsd - totalInvestedUsd),
      totalDailyUsd,
      liquidityCurrentUsd,
      farmingCurrentUsd,
    };
  }, [farmingPositions, liquidityPositions, protectedPosition, rwaPositions, solPrice, stakingPositions]);

  const refreshAll = useCallback(async () => {
    refreshBalance();
    await Promise.all([
      staking.refreshBalances(),
      farming.refreshData(),
      liquidity.refreshData(),
      usdy.refetch(),
      kamino.refetch(),
      marginfi.refetch(),
      meteoraVault.refetch(),
      maple.refetch(),
    ]);
  }, [
    farming,
    kamino,
    liquidity,
    maple,
    marginfi,
    meteoraVault,
    refreshBalance,
    staking,
    usdy,
  ]);

  useEffect(() => {
    if (!walletAddress) return;
    const interval = window.setInterval(() => {
      refreshAll();
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [walletAddress, refreshAll]);

  return {
    isAuthenticated,
    walletAddress,
    brlRate: rate,
    solPrice,
    // Show loading on first fetch when there's nothing discovered yet (covers liquidity bulk discovery too).
    isLoading:
      (staking.isLoading && stakingPositions.length === 0) ||
      (liquidity.isDiscovering && liquidityPositions.length === 0),
    isDiscoveringLiquidity: liquidity.isDiscovering,
    summary,
    stakingPositions,
    farmingPositions,
    liquidityPositions,
    rwaPositions,
    protectedPosition,
    refreshAll,
    stakingActions: {
      isWithdrawing: staking.isWithdrawing,
      withdraw: staking.withdraw,
    },
    farmingActions: {
      isWithdrawing: farming.isWithdrawing,
      withdraw: farming.withdraw,
      toggleAutoCompound: farming.toggleAutoCompound,
    },
    liquidityActions: {
      isWithdrawing: liquidity.isWithdrawing,
      withdraw: liquidity.withdraw,
    },
  };
};