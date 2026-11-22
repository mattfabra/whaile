import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { readChartCache, writeChartCache } from "@/utils/portfolioCache";

export type PortfolioHistoryPeriod = 7 | 30 | 90;

export interface PortfolioHistoryPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface Params {
  portfolioValue: number;
  period: PortfolioHistoryPeriod;
}

const UPSERT_DEBOUNCE_MS = 5_000;

function toIsoDate(d: Date) {
  return d.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}

export function formatPortfolioHistoryLabel(date: Date, period: PortfolioHistoryPeriod): string {
  if (period === 90) {
    return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "2-digit", timeZone: "UTC" }).replace(".", "");
  }
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function usePortfolioValueHistory({ portfolioValue, period }: Params) {
  const { walletAddress } = useUnifiedWallet();
  const [rawSnapshots, setRawSnapshots] = useState<Array<{ snapshot_date: string; total_value_usd: number }>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const upsertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Optimistic seed: paint cached chart immediately so navigation doesn't flash.
  const seed = useMemo(() => readChartCache(walletAddress, period), [walletAddress, period]);
  const [seededPoints, setSeededPoints] = useState<PortfolioHistoryPoint[] | null>(
    seed?.points ?? null,
  );

  // Load history for current wallet + period
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!walletAddress) {
        setRawSnapshots([]);
        return;
      }
      setIsLoading(true);
      try {
        const { data: userData } = await supabase.auth.getUser();
        const uid = userData?.user?.id;
        if (!uid) {
          setRawSnapshots([]);
          return;
        }
        const from = new Date();
        from.setUTCDate(from.getUTCDate() - (period - 1));
        const { data, error } = await supabase
          .from("portfolio_value_snapshots")
          .select("snapshot_date,total_value_usd")
          .eq("user_id", uid)
          .eq("wallet_address", walletAddress)
          .gte("snapshot_date", toIsoDate(from))
          .order("snapshot_date", { ascending: true });
        if (error) {
          console.warn("[portfolio-history] load error:", error.message);
          if (!cancelled) setRawSnapshots([]);
          return;
        }
        if (!cancelled) {
          setRawSnapshots(
            (data ?? []).map((r: any) => ({
              snapshot_date: r.snapshot_date,
              total_value_usd: Number(r.total_value_usd) || 0,
            })),
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [walletAddress, period, refreshTick]);

  // Debounced upsert of today's snapshot whenever portfolioValue stabilizes
  useEffect(() => {
    if (!walletAddress) return;
    if (!Number.isFinite(portfolioValue) || portfolioValue <= 0) return;

    if (upsertTimerRef.current) clearTimeout(upsertTimerRef.current);
    upsertTimerRef.current = setTimeout(async () => {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const uid = userData?.user?.id;
        if (!uid) return;
        const today = toIsoDate(new Date());
        const { error } = await supabase
          .from("portfolio_value_snapshots")
          .upsert(
            {
              user_id: uid,
              wallet_address: walletAddress,
              snapshot_date: today,
              total_value_usd: Number(portfolioValue.toFixed(2)),
              total_value_brl: 0,
            },
            { onConflict: "user_id,wallet_address,snapshot_date" },
          );
        if (error) {
          console.warn("[portfolio-history] upsert error:", error.message);
        } else {
          setRefreshTick((n) => n + 1);
        }
      } catch (err) {
        console.warn("[portfolio-history] upsert exception:", err);
      }
    }, UPSERT_DEBOUNCE_MS);

    return () => {
      if (upsertTimerRef.current) clearTimeout(upsertTimerRef.current);
    };
  }, [walletAddress, portfolioValue]);

  // Build continuous series (forward-fill) for [today-period+1 .. today]
  const chartData = useMemo<PortfolioHistoryPoint[]>(() => {
    if (!walletAddress) return [];

    // Build a map by date
    const byDate = new Map<string, number>();
    for (const s of rawSnapshots) byDate.set(s.snapshot_date, s.total_value_usd);

    const today = new Date();
    const points: PortfolioHistoryPoint[] = [];
    let lastValue: number | null = null;

    // Determine start value: nearest snapshot on or before window start (already included via query? no — query >= from)
    // If no snapshot at window start, use first available in-window value as seed once encountered.
    for (let i = period - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setUTCDate(today.getUTCDate() - i);
      const key = toIsoDate(d);
      if (byDate.has(key)) {
        lastValue = byDate.get(key) ?? null;
      }
      if (i === 0 && Number.isFinite(portfolioValue) && portfolioValue > 0) {
        // Always pin last point to live value
        lastValue = Number(portfolioValue.toFixed(2));
      }
      if (lastValue === null) {
        continue; // skip leading empty days until we have a value
      }
      points.push({
        name: formatPortfolioHistoryLabel(d, period),
        timestamp: d.getTime(),
        value: lastValue,
      });
    }

    // If there's no series yet but we have a live value, show single point
    if (points.length === 0 && Number.isFinite(portfolioValue) && portfolioValue > 0) {
      const d = new Date();
      points.push({
        name: formatPortfolioHistoryLabel(d, period),
        timestamp: d.getTime(),
        value: Number(portfolioValue.toFixed(2)),
      });
    }

    return points;
  }, [rawSnapshots, period, portfolioValue, walletAddress]);

  // Persist freshly computed chart for optimistic seeding on next mount.
  useEffect(() => {
    if (!walletAddress) return;
    if (!chartData || chartData.length === 0) return;
    writeChartCache(walletAddress, period, chartData);
  }, [walletAddress, period, chartData]);

  // Prefer fresh data as soon as we have any; otherwise show the cached seed.
  const displayed = chartData.length > 0 ? chartData : (seededPoints ?? []);

  const refresh = useCallback(() => {
    setSeededPoints(null);
    setRefreshTick((n) => n + 1);
  }, []);

  return { chartData: displayed, isLoading, refresh };
}
