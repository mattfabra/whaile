import { useMemo, useRef, useState, type PointerEvent } from "react";
import { curveMonotoneX, line } from "d3-shape";
import { AnimateNumber } from "@/components/ui/animated-blur-number";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";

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
  const { rate } = useUsdBrlRate();
  const pathRef = useRef<SVGPathElement>(null);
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
    return <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Carregando histórico...</div>;
  }

  if (!chart) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
        <span>{data.length === 1 ? "Seu histórico começou hoje" : "Faça seu primeiro aporte para ver o gráfico"}</span>
        {data.length === 1 && <span className="text-xs">A linha aparece com novos registros reais.</span>}
      </div>
    );
  }

  const updateCursor = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const x = Math.max(0, Math.min(WIDTH, ((event.clientX - rect.left) / rect.width) * WIDTH));
    const exactIndex = (x / WIDTH) * (chart.points.length - 1);
    const leftIndex = Math.min(chart.points.length - 2, Math.floor(exactIndex));
    const fraction = exactIndex - leftIndex;
    const left = chart.points[leftIndex];
    const right = chart.points[leftIndex + 1];
    const path = pathRef.current;
    let y = left.y + (right.y - left.y) * fraction;
    if (path) {
      let start = 0;
      let end = path.getTotalLength();
      for (let i = 0; i < 15; i++) {
        const mid = (start + end) / 2;
        const point = path.getPointAtLength(mid);
        if (point.x < x) start = mid;
        else end = mid;
      }
      y = path.getPointAtLength((start + end) / 2).y;
    }
    setCursor({
      x,
      y,
      value: left.value + (right.value - left.value) * fraction,
      timestamp: left.timestamp + (right.timestamp - left.timestamp) * fraction,
    });
  };

  const date = cursor && new Date(cursor.timestamp).toLocaleDateString("pt-BR", {
    day: "2-digit", month: "short", year: "numeric",
  });

  return (
    <div className="relative h-full w-full select-none" aria-label="Histórico real da carteira; toque ou mova o mouse para consultar valores">
      {cursor && (
        <div className="pointer-events-none absolute left-2 top-0 z-10 flex items-baseline gap-2" aria-live="off">
          <AnimateNumber
            value={cursor.value * (rate || 0)}
            locale="pt-BR"
            format={{ style: "currency", currency: "BRL", maximumFractionDigits: 2 }}
            className="text-base font-bold text-foreground"
          />
          <span className="text-xs text-muted-foreground">{date}</span>
        </div>
      )}
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="h-full w-full touch-pan-y overflow-visible"
        role="img"
        aria-label="Evolução do valor da carteira"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          updateCursor(event);
        }}
        onPointerMove={updateCursor}
        onPointerLeave={() => setCursor(null)}
        onPointerUp={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          setCursor(null);
        }}
        onPointerCancel={() => setCursor(null)}
      >
        <defs>
          <clipPath id="portfolio-chart-reveal">
            <rect x="0" y="0" width={cursor?.x ?? WIDTH} height={HEIGHT} />
          </clipPath>
        </defs>
        <path d={chart.path || ""} fill="none" stroke="hsl(var(--muted))" strokeWidth="3.5" vectorEffect="non-scaling-stroke" />
        <path
          ref={pathRef}
          d={chart.path || ""}
          fill="none"
          stroke="hsl(var(--portfolio-chart-up))"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          clipPath="url(#portfolio-chart-reveal)"
          className="portfolio-chart-draw"
          pathLength={1}
        />
        {cursor && (
          <g className="pointer-events-none">
            <line x1={cursor.x} x2={cursor.x} y1={TOP - 10} y2={HEIGHT - 8} stroke="hsl(var(--muted-foreground))" strokeOpacity="0.75" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <line x1="0" x2={WIDTH} y1={cursor.y} y2={cursor.y} stroke="hsl(var(--muted-foreground))" strokeOpacity="0.45" strokeDasharray="4 4" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <circle cx={cursor.x} cy={cursor.y} r="7" fill="hsl(var(--portfolio-chart-up))" stroke="hsl(var(--background))" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </g>
        )}
      </svg>
    </div>
  );
};