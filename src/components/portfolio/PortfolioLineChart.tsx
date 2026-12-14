import { useMemo, useState, type PointerEvent } from "react";
import { curveMonotoneX, line } from "d3-shape";
import { useReducedMotion } from "motion/react";
import { AnimateNumber } from "@/components/ui/animated-blur-number";
import { NumberPuff } from "@/components/ui/number-puff";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { WhaileLoading } from "@/components/whaile/WhaileLoading";
import { useLanguage } from "@/contexts/LanguageContext";
import { intlLocale } from "@/lib/i18n/messages";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface PortfolioLineChartProps {
  data: HistoricalDataPoint[];
  isLoading: boolean;
}

const WIDTH = 1000;
const HEIGHT = 200;
const TOP = 24;
const BOTTOM = 174;

export const PortfolioLineChart = ({ data, isLoading }: PortfolioLineChartProps) => {
  const { t, locale } = useLanguage();
  const numberLocale = intlLocale(locale);
  const { rate } = useUsdBrlRate();
  const reduced = useReducedMotion();
  const [isInteracting, setIsInteracting] = useState(false);
  const [cursor, setCursor] = useState<{ x: number; y: number; value: number; timestamp: number } | null>(null);

  const chart = useMemo(() => {
    if (data.length < 2) return null;
    const values = data.map((point) => point.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min;
    const padding = span > 0 ? span * 0.18 : Math.max(Math.abs(max) * 0.05, 1);
    const lower = min - padding;
    const range = span + padding * 2;
    const points = data.map((point, index) => ({
      x: (index / (data.length - 1)) * WIDTH,
      y: BOTTOM - ((point.value - lower) / range) * (BOTTOM - TOP),
      value: point.value,
      timestamp: point.timestamp,
    }));
    const path = line<(typeof points)[number]>()
      .x((point) => point.x)
      .y((point) => point.y)
      .curve(curveMonotoneX)(points);
    return { points, path };
  }, [data]);

  if (isLoading && data.length === 0) {
    return <div className="flex h-full items-center justify-center"><WhaileLoading /></div>;
  }

  if (!chart) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
        <span>{data.length === 1 ? t("portfolio.historyStartedToday") : t("portfolio.firstDepositForChart")}</span>
        {data.length === 1 && <span className="text-xs">{t("portfolio.lineAppearsWithRecords")}</span>}
      </div>
    );
  }

  const updateCursor = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const x = Math.max(0, Math.min(WIDTH, ((event.clientX - rect.left) / rect.width) * WIDTH));
    // Snap to a recorded sample: never present a value between snapshots as fact.
    const index = Math.min(chart.points.length - 1, Math.round((x / WIDTH) * (chart.points.length - 1)));
    const point = chart.points[index];
    setIsInteracting(true);
    setCursor({
      x: point.x,
      y: point.y,
      value: point.value,
      timestamp: point.timestamp,
    });
  };

  const date = cursor && new Date(cursor.timestamp).toLocaleDateString(numberLocale, {
    day: "2-digit", month: "short", year: "numeric",
  });

  return (
    <div className="relative h-full w-full select-none" aria-label={t("portfolio.historyAria")}>
      {cursor && (
        <div className="pointer-events-none absolute left-2 top-0 z-10 flex items-baseline gap-2" aria-live="off">
          <span className="inline-flex items-baseline gap-1 whitespace-nowrap text-base font-bold tabular-nums text-foreground">
            <span>{rate ? "R$" : "US$"}</span>
            <NumberPuff value={rate ? cursor.value * rate : cursor.value}>
              <AnimateNumber
                value={rate ? cursor.value * rate : cursor.value}
                locale={numberLocale}
                blur={3}
                duration={reduced ? 0 : isInteracting ? 180 : 450}
                format={{ style: "decimal", minimumFractionDigits: 2, maximumFractionDigits: 2 }}
              />
            </NumberPuff>
          </span>
          <span className="text-xs text-muted-foreground">{date}</span>
        </div>
      )}
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="h-full w-full touch-pan-y overflow-visible"
        role="img"
        aria-label={t("portfolio.chartValueTitle")}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          updateCursor(event);
        }}
        onPointerMove={updateCursor}
        onPointerLeave={() => { setIsInteracting(false); setCursor(null); }}
        onPointerUp={(event) => {
          setIsInteracting(false);
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={() => { setIsInteracting(false); setCursor(null); }}
      >
        <defs>
          <clipPath id="portfolio-chart-reveal">
            <rect x="0" y="0" width={cursor?.x ?? WIDTH} height={HEIGHT} />
          </clipPath>
        </defs>
        <path d={chart.path || ""} fill="none" stroke="hsl(var(--muted-foreground) / 0.22)" strokeWidth="3.5" vectorEffect="non-scaling-stroke" />
        <path
          d={chart.path || ""}
          fill="none"
          stroke="hsl(var(--portfolio-chart-up))"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          clipPath="url(#portfolio-chart-reveal)"
        />
        {cursor && (
          <g className="pointer-events-none">
            <line
              x1={cursor.x}
              x2={cursor.x}
              y1={0}
              y2={HEIGHT}
              stroke="hsl(var(--muted-foreground) / 0.35)"
              strokeWidth="1.5"
              strokeDasharray="4 5"
              vectorEffect="non-scaling-stroke"
            />
            <circle
              cx={cursor.x}
              cy={cursor.y}
              r="7"
              fill="hsl(var(--portfolio-chart-up))"
              stroke="hsl(var(--background))"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        )}
      </svg>
    </div>
  );
};