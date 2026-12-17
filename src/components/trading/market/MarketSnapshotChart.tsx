import { displayAssetTicker } from "@/lib/assetDisplay";
import { useId, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useCryptoPriceChart } from "@/hooks/useCryptoPriceChart";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { Button } from "@/components/ui/button";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { AnimateNumber } from "@/components/ui/animated-blur-number";
import { NumberPuff } from "@/components/ui/number-puff";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage, intlLocale, type MessageKey } from "@/lib/i18n/messages";

const CHART_UP = "hsl(var(--success))";
const CHART_DOWN = "hsl(var(--destructive))";
const HAIRLINE = "hsl(var(--border))";
const SURFACE = "hsl(var(--card))";
const TEXT = "hsl(var(--foreground))";
const TEXT_MUTED = "hsl(var(--muted-foreground))";
const EASE = [0.16, 1, 0.3, 1] as const;

const PERIODS: Array<{ range: "24h" | "7d" | "30d" | "90d"; labelKey: MessageKey; chatLabelKey: MessageKey }> = [
  { range: "24h", labelKey: "market.period1d", chatLabelKey: "market.period24h" },
  { range: "7d", labelKey: "market.period1w", chatLabelKey: "market.period7d" },
  { range: "30d", labelKey: "market.period1m", chatLabelKey: "market.period30d" },
  { range: "90d", labelKey: "market.period3m", chatLabelKey: "market.period90d" },
];

const W = 600;
const H = 250;

interface MarketSnapshotChartProps {
  symbol: string;
  name?: string;
  className?: string;
  chat?: boolean;
}

export const MarketSnapshotChart = ({ symbol, name, className, chat = false }: MarketSnapshotChartProps) => {
  const { t, locale } = useLanguage();
  const numberLocale = intlLocale(locale);
  const periodId = useId();
  const reduced = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const [periodIndex, setPeriodIndex] = useState(1);
  const [hover, setHover] = useState<number | null>(null);

  const period = PERIODS[periodIndex];
  const { getPriceBySymbol } = useCryptoPrices();
  const { rate } = useUsdBrlRate();

  const current = getPriceBySymbol(symbol);
  const { chartData, isLoading, error, lastUpdate } = useCryptoPriceChart(symbol, period.range, {
    basePrice: Number(current?.price) || 0,
    priceUpdatedAt: current?.lastUpdated,
    change24h: Number(current?.change24h) || 0,
  });
  const brl = rate || 0;

  // Keep the previous period's real samples on screen while the next period loads.
  const lastShown = useRef<{ symbol: string; points: typeof chartData }>({ symbol, points: [] });
  const shownPoints = useMemo(() => {
    const valid = chartData.filter((point) => Number.isFinite(Number(point.price)));
    if (valid.length > 1) {
      lastShown.current = { symbol, points: valid };
      return valid;
    }
    if (isLoading && lastShown.current.symbol === symbol && lastShown.current.points.length > 1) {
      return lastShown.current.points;
    }
    return valid;
  }, [chartData, isLoading, symbol]);
  const isStale = shownPoints !== chartData && isLoading;

  const data = useMemo(() => shownPoints.map((point) => Number(point.price)), [shownPoints]);

  const stamps = useMemo(() => shownPoints.map((point) => point.timestamp), [shownPoints]);

  const low = Math.min(...data), high = Math.max(...data);
  const pad = Math.max((high - low) * 0.1, Math.abs(low) * 0.0001);
  const min = chat ? low - pad : low * 0.97;
  const max = chat ? high + pad : high * 1.02;
  const x = (i: number) => 8 + (i / Math.max(1, data.length - 1)) * (W - 16);
  const y = (v: number) => 8 + (1 - (v - min) / (max - min || 1)) * (H - 18);
  const path = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");

  const active = hover == null ? data.length - 1 : Math.min(hover, data.length - 1);
  const price = Number(data[active]) || (hover == null ? Number(current?.price) || 0 : 0);
  const first = Number(data[0] ?? 0) || 0;
  const delta = price - first;
  const pct = first ? (delta / first) * 100 : 0;
  const positive = delta >= 0;
  const color = positive ? CHART_UP : CHART_DOWN;

  const fmt = (input: number) => {
    const value = Number.isFinite(Number(input)) ? Number(input) : 0;
    return (value * (brl || 1)).toLocaleString(numberLocale, {
      style: "currency",
      currency: brl ? "BRL" : "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: Math.abs(value * (brl || 1)) < 1 ? 6 : 2,
    });
  };

  const onMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const bounds = svgRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const ratio = (event.clientX - bounds.left) / bounds.width;
    setHover(Math.max(0, Math.min(data.length - 1, Math.round(ratio * (data.length - 1)))));
  };

  const hoverStamp = (i: number) => {
    const ts = stamps[i];
    if (!ts) return "";
    const d = new Date(ts);
    return period.range === "24h"
      ? d.toLocaleTimeString(numberLocale, { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString(numberLocale, { day: "2-digit", month: "short" });
  };

  return (
    <div
      className={`w-full max-w-none ${chat ? "[contain:layout_paint]" : ""} ${className || ""}`}
    >
      <div className="flex items-start justify-between pb-3 pt-2">
        <div className="min-w-0 flex-1">
          <div className="mt-1.5 flex min-h-[44px] flex-col justify-start tabular-nums">
            <span className="whitespace-nowrap text-[22px] font-semibold leading-7 text-foreground">
              {price > 0 ? <span className="inline-flex items-baseline gap-1"><span>{brl ? "R$" : "US$"}</span>{chat ? <span>{(price * (brl || 1)).toLocaleString(numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: Math.abs(price * (brl || 1)) < 1 ? 6 : 2 })}</span> : <NumberPuff value={price * (brl || 1)}><AnimateNumber value={price * (brl || 1)} locale={numberLocale} blur={3} duration={reduced ? 0 : hover != null ? 180 : 450} format={{ style: "decimal", minimumFractionDigits: 2, maximumFractionDigits: Math.abs(price * (brl || 1)) < 1 ? 6 : 2 }} /></NumberPuff>}</span> : t("market.quoteUnavailable")}
            </span>
            <span className={`min-h-4 text-[11px] font-semibold leading-4 transition-colors duration-300 ${positive ? "text-success" : "text-destructive"}`}>
              {data.length > 1 && (
                <>
                  {positive ? "+" : ""}
                  {fmt(delta)} ({pct >= 0 ? "+" : ""}
                  {pct.toFixed(2)}%)
                </>
              )}
            </span>
          </div>
        </div>
        <span className="ml-2 mt-1.5 flex shrink-0 items-center gap-1.5 text-[12px] font-semibold text-foreground">
          <CryptoLogo symbol={symbol} size="sm" />
          {displayAssetTicker(symbol)}
        </span>
      </div>

      <div className={`relative transition-opacity duration-300 ${isStale ? "opacity-50" : "opacity-100"}`}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className={chat ? "h-[150px] w-full touch-pan-y select-none" : "h-[220px] w-full touch-none sm:h-[300px]"}
          preserveAspectRatio="none"
          onPointerDown={(event) => {
            if (!chat) event.currentTarget.setPointerCapture(event.pointerId);
            onMove(event);
          }}
          onPointerMove={onMove}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onPointerCancel={() => setHover(null)}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label={fillMessage(t("market.priceAria"), displayAssetTicker(symbol))}
        >
          {!chat && [0.33, 0.66].map((p) => (
            <line
              key={p}
              x1="8"
              x2={W - 8}
              y1={8 + p * (H - 18)}
              y2={8 + p * (H - 18)}
              stroke={HAIRLINE}
              strokeDasharray="2 5"
            />
          ))}
          {data.length > 1 && <motion.path
            key={symbol}
            d={path}
            fill="none"
            stroke={color}
            strokeWidth="1.8"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={reduced || chat ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.65, ease: EASE }}
          />}
          {hover != null && data.length > 1 && (
            <>
              <line x1={x(active)} x2={x(active)} y1="8" y2={H - 10} stroke={HAIRLINE} vectorEffect="non-scaling-stroke" strokeDasharray="3 4" />
              <ellipse cx={x(active)} cy={y(price)} rx={chat ? 5 : 3} ry={chat ? 7 : 3} fill={color} stroke={SURFACE} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            </>
          )}
        </svg>
        {hover != null && hoverStamp(active) && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[9px] tabular-nums"
            style={{
              left: `${Math.max(12, Math.min(88, (x(active) / W) * 100)).toFixed(1)}%`,
              background: SURFACE,
              borderColor: HAIRLINE,
              color: TEXT_MUTED,
            }}
            role="status"
          >
            {hoverStamp(active)}
          </div>
        )}
      </div>

      <div className="pb-2 pt-4">
        <div className={chat ? "flex items-center gap-1 rounded-full bg-muted/50 p-1" : "flex items-center justify-between gap-1"}>
          {PERIODS.map((item, index) => {
            const isActive = index === periodIndex;
            return (
              <Button
                variant="ghost"
                key={item.range}
                type="button"
                onClick={() => {
                  setPeriodIndex(index);
                  setHover(null);
                }}
                aria-pressed={isActive}
                className={chat ? "relative h-8 min-w-0 flex-1 rounded-full px-2 text-[10px] font-semibold transition-colors" : "relative rounded-md px-2 py-1.5 text-[10px] font-semibold transition-colors"}
                style={{
                  color: isActive ? TEXT : TEXT_MUTED,
                  background: !chat && isActive ? "hsl(var(--muted))" : "transparent",
                }}
              >
                <span className="relative z-10">{t(chat ? item.chatLabelKey : item.labelKey)}</span>
                {isActive && chat && <span className="absolute inset-0 rounded-full bg-accent" />}
                {isActive && !chat && (
                  <motion.span
                    layoutId={`msnap-period-${periodId}`}
                    className={chat ? "absolute inset-0 rounded-full bg-accent" : "absolute inset-x-1.5 -bottom-[5px] h-[3px] rounded-t-full"}
                    style={chat ? undefined : { background: color }}
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
              </Button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-between text-[10px] tabular-nums" style={{ color: TEXT_MUTED }}>
          <span>{isLoading ? t("market.updating") : lastUpdate ? fillMessage(t("market.quoteAt"), lastUpdate.toLocaleTimeString(numberLocale, { hour: "2-digit", minute: "2-digit" })) : t("market.quoteUnavailable")}</span>
          <span>{brl ? "BRL" : "USD"}</span>
        </div>
        {error && <p className="mt-2 text-xs text-muted-foreground" role="status">{error}</p>}
      </div>
    </div>
  );
};

export default MarketSnapshotChart;
