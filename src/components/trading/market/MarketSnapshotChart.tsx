import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCryptoPriceChart } from "@/hooks/useCryptoPriceChart";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";

const CHART_UP = "hsl(var(--success))";
const CHART_DOWN = "hsl(var(--destructive))";
const HAIRLINE = "hsl(var(--border))";
const SURFACE = "hsl(var(--card))";
const TEXT = "hsl(var(--foreground))";
const TEXT_MUTED = "hsl(var(--muted-foreground))";
const EASE = [0.16, 1, 0.3, 1] as const;

const PERIODS = [
  { label: "1D", range: "24h" as const },
  { label: "1S", range: "7d" as const },
  { label: "1M", range: "30d" as const },
  { label: "3M", range: "90d" as const },
];

const W = 600;
const H = 150;

interface MarketSnapshotChartProps {
  symbol: string;
  name?: string;
  className?: string;
}

export const MarketSnapshotChart = ({ symbol, name, className }: MarketSnapshotChartProps) => {
  const reduced = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const [periodIndex, setPeriodIndex] = useState(1);
  const [hover, setHover] = useState<number | null>(null);

  const period = PERIODS[periodIndex];
  const { getPriceBySymbol } = useCryptoPrices();
  const { rate } = useUsdBrlRate();

  const current = getPriceBySymbol(symbol);
  const { chartData, isLoading } = useCryptoPriceChart(symbol, period.range, {
    basePrice: Number(current?.price) || 0,
    change24h: Number(current?.change24h) || 0,
  });
  const brl = rate || 0;

  const data = useMemo(() => {
    const series = chartData
      .map((point) => Number(point.price))
      .filter((value) => Number.isFinite(value));
    if (series.length > 1) return series;
    const fallback = Number(current?.price) || 0;
    return Array.from({ length: 12 }, () => fallback);
  }, [chartData, current?.price]);

  const stamps = useMemo(() => chartData.map((point) => point.timestamp), [chartData]);

  const min = Math.min(...data) * 0.97;
  const max = Math.max(...data) * 1.02;
  const x = (i: number) => 8 + (i / Math.max(1, data.length - 1)) * (W - 16);
  const y = (v: number) => 8 + (1 - (v - min) / (max - min || 1)) * (H - 18);
  const path = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");

  const active = hover == null ? data.length - 1 : hover;
  const price = Number(data[active] ?? 0) || 0;
  const first = Number(data[0] ?? 0) || 0;
  const delta = price - first;
  const pct = first ? (delta / first) * 100 : 0;
  const positive = delta >= 0;
  const color = positive ? CHART_UP : CHART_DOWN;

  const fmt = (input: number) => {
    const value = Number.isFinite(Number(input)) ? Number(input) : 0;
    return (value * (brl || 1)).toLocaleString("pt-BR", {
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
    return period.label === "1D"
      ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  };

  return (
    <div
      className={`w-full max-w-none overflow-hidden rounded-lg border ${className || ""}`}
      style={{ background: SURFACE, borderColor: HAIRLINE }}
    >
      <div className="flex items-start justify-between px-5 pb-2 pt-5">
        <div>
          <p className="text-sm font-semibold leading-snug" style={{ color: TEXT }}>
            Resumo de {name || current?.name || symbol} nos últimos 7 dias
          </p>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={price.toFixed(4)}
                className="text-[22px] font-semibold tracking-[-0.035em]"
                style={{ color: TEXT }}
                initial={reduced ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {fmt(price)}
              </motion.span>
            </AnimatePresence>
            <span className="text-[11px] font-semibold" style={{ color }}>
              {positive ? "+" : ""}
              {fmt(delta)} ({pct >= 0 ? "+" : ""}
              {pct.toFixed(2)}%)
            </span>
          </div>
        </div>
        <span className="text-[12px] font-semibold" style={{ color: TEXT }}>
          {symbol}
        </span>
      </div>

      <div className="relative px-3">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-none"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label={`Preço de ${symbol}`}
        >
          {[0.33, 0.66].map((p) => (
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
          <motion.path
            key={`${symbol}-${period.label}`}
            d={path}
            fill="none"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
            initial={reduced ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.65, ease: EASE }}
          />
          {hover != null && (
            <>
              <line x1={x(active)} x2={x(active)} y1="8" y2={H - 10} stroke={HAIRLINE} />
              <circle cx={x(active)} cy={y(price)} r="3" fill={color} stroke={SURFACE} strokeWidth="1.5" />
            </>
          )}
        </svg>
        {hover != null && hoverStamp(active) && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[9px] tabular-nums"
            style={{
              left: `${((x(active) / W) * 100).toFixed(1)}%`,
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

      <div className="border-t px-4 pb-4 pt-3" style={{ borderColor: HAIRLINE }}>
        <div className="flex items-center justify-between gap-1">
          {PERIODS.map((item, index) => {
            const isActive = index === periodIndex;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setPeriodIndex(index);
                  setHover(null);
                }}
                className="relative rounded-md px-2 py-1.5 text-[10px] font-semibold transition-colors"
                style={{
                  color: isActive ? TEXT : TEXT_MUTED,
                  background: isActive ? "hsl(var(--muted))" : "transparent",
                }}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="msnap-period-tab"
                    className="absolute inset-x-1.5 -bottom-[5px] h-[3px] rounded-t-full"
                    style={{ background: color }}
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-between text-[10px] tabular-nums" style={{ color: TEXT_MUTED }}>
          <span>{isLoading ? "Atualizando..." : `Atualizado ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`}</span>
          <span>{brl ? "BRL" : "USD"}</span>
        </div>
      </div>
    </div>
  );
};

export default MarketSnapshotChart;
