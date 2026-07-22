import { useState, useEffect, useRef, useCallback } from "react";
import { fetchHistoricalPrices } from "@/services/crypto/priceHistory";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface UsePortfolioChartDataParams {
  assets: any[];
  transactions: any[];
  portfolioValue: number;
}

const CHART_DATA_KEY = "portfolio_chart_data";
const CHART_TIMESTAMP_KEY = "portfolio_chart_timestamp";
const CHART_DIGEST_KEY = "portfolio_chart_digest";
const CACHE_TTL_MS = 5 * 60 * 1000;
const DAYS = 6; // → 7 points

function fmt(d: Date) {
  return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
}

export function usePortfolioChartData({
  assets,
  transactions: _transactions,
  portfolioValue,
}: UsePortfolioChartDataParams) {
  const [chartData, setChartData] = useState<HistoricalDataPoint[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [refreshCounter, setRefreshCounter] = useState(0);
  const inFlightRef = useRef<string>("");

  const digest = `${portfolioValue.toFixed(2)}|${assets
    .map((a) => `${a.symbol}:${Number(a.amount ?? 0).toFixed(6)}`)
    .sort()
    .join(",")}`;

  useEffect(() => {
    const run = async () => {
      // Nothing to draw
      if (!assets.length || portfolioValue <= 0) {
        setChartData([]);
        return;
      }

      // localStorage cache
      try {
        const cachedDigest = localStorage.getItem(CHART_DIGEST_KEY);
        const cachedTs = Number(localStorage.getItem(CHART_TIMESTAMP_KEY) || 0);
        const cachedData = localStorage.getItem(CHART_DATA_KEY);
        if (
          cachedDigest === digest &&
          cachedData &&
          Date.now() - cachedTs < CACHE_TTL_MS
        ) {
          setChartData(JSON.parse(cachedData));
          return;
        }
      } catch {
        /* ignore */
      }

      if (inFlightRef.current === digest) return;
      inFlightRef.current = digest;
      setIsLoadingChart(true);

      try {
        const holdings = assets
          .filter((a) => Number(a.amount) > 0 && Number(a.price) > 0)
          .map((a) => ({
            symbol: String(a.symbol),
            amount: Number(a.amount),
            currentPrice: Number(a.price),
          }));

        const history = await fetchHistoricalPrices(holdings, DAYS);

        const today = new Date();
        const points: HistoricalDataPoint[] = [];
        for (let i = DAYS; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          const idx = DAYS - i; // 0 = oldest, DAYS = today
          let value = 0;
          for (const h of holdings) {
            const series = history[h.symbol];
            const price = series?.[idx] ?? h.currentPrice;
            value += h.amount * price;
          }
          points.push({
            name: fmt(d),
            timestamp: d.getTime(),
            value: Number(value.toFixed(2)),
          });
        }

        // Align today's point with the live portfolio value
        if (points.length) {
          points[points.length - 1].value = Number(portfolioValue.toFixed(2));
        }

        setChartData(points);
        try {
          localStorage.setItem(CHART_DATA_KEY, JSON.stringify(points));
          localStorage.setItem(CHART_TIMESTAMP_KEY, String(Date.now()));
          localStorage.setItem(CHART_DIGEST_KEY, digest);
        } catch {
          /* ignore */
        }
      } catch (e) {
        console.error("[usePortfolioChartData] failed:", e);
        // Fallback: flat 7-point line at current portfolio value
        const today = new Date();
        const flat: HistoricalDataPoint[] = [];
        for (let i = DAYS; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          flat.push({
            name: fmt(d),
            timestamp: d.getTime(),
            value: Number(portfolioValue.toFixed(2)),
          });
        }
        setChartData(flat);
      } finally {
        setIsLoadingChart(false);
        inFlightRef.current = "";
      }
    };

    run();
  }, [digest, assets, portfolioValue, refreshCounter]);

  useEffect(() => {
    const bump = () => setRefreshCounter((c) => c + 1);
    window.addEventListener("portfolio-updated", bump);
    window.addEventListener("swap-transaction", bump);
    return () => {
      window.removeEventListener("portfolio-updated", bump);
      window.removeEventListener("swap-transaction", bump);
    };
  }, []);

  const refreshChartData = useCallback(() => {
    try {
      localStorage.removeItem(CHART_DATA_KEY);
      localStorage.removeItem(CHART_TIMESTAMP_KEY);
      localStorage.removeItem(CHART_DIGEST_KEY);
    } catch {
      /* ignore */
    }
    setRefreshCounter((c) => c + 1);
  }, []);

  return { chartData, isLoadingChart, refreshChartData };
}
