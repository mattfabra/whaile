import { displayAssetTicker } from "@/lib/assetDisplay";
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowUp, ArrowDown } from "lucide-react";
import { useCryptoPriceChart } from "@/hooks/useCryptoPriceChart";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { getXStockUsdPrice, peekXStockUsdPrice } from "@/services/solana/xstockPriceCache";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage, intlLocale } from "@/lib/i18n/messages";

const svgWidth = 150;
const svgHeight = 60;

const generateSmoothPath = (points: number[], width: number, height: number) => {
  if (!points || points.length < 2) return `M 0 ${height}`;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const norm = (v: number) => (max === min ? 50 : ((v - min) / (max - min)) * 100);

  const xStep = width / (points.length - 1);
  const pathData = points.map((point, i) => {
    const x = i * xStep;
    const y = height - (norm(point) / 100) * (height * 0.8) - height * 0.1;
    return [x, y] as const;
  });

  let path = `M ${pathData[0][0]} ${pathData[0][1]}`;
  for (let i = 0; i < pathData.length - 1; i++) {
    const [x1, y1] = pathData[i];
    const [x2, y2] = pathData[i + 1];
    const midX = (x1 + x2) / 2;
    path += ` C ${midX},${y1} ${midX},${y2} ${x2},${y2}`;
  }
  return path;
};

interface TokenStatsWidgetProps {
  symbol: string;
  compact?: boolean;
}

export const TokenStatsWidget: React.FC<TokenStatsWidgetProps> = ({ symbol, compact = false }) => {
  const { t, locale } = useLanguage();
  const numberLocale = intlLocale(locale);
  const gradientId = `token-stats-${useId().replace(/:/g, '')}`;
  const { getPriceBySymbol } = useCryptoPrices();
  const { rate } = useUsdBrlRate();
  const priceInfo = getPriceBySymbol(symbol);
  const linePathRef = useRef<SVGPathElement>(null);
  const areaPathRef = useRef<SVGPathElement>(null);

  const info = priceInfo;
  const feedPriceUsd = Number(info?.price) || 0;

  // Fallback: tokens fora do feed principal (BONK, JUP, RAY, PYTH, HUMAN...)
  // têm a cotação derivada de uma rota Jupiter token -> USDC.
  const [fallbackUsd, setFallbackUsd] = useState<number>(() =>
    symbol ? peekXStockUsdPrice(symbol) || 0 : 0,
  );

  useEffect(() => {
    let alive = true;
    if (!symbol || feedPriceUsd > 0) {
      setFallbackUsd(0);
      return;
    }
    setFallbackUsd(peekXStockUsdPrice(symbol) || 0);
    getXStockUsdPrice(symbol)
      .then((p) => { if (alive && Number.isFinite(p) && p > 0) setFallbackUsd(p); })
      .catch(() => {});
    return () => { alive = false; };
  }, [symbol, feedPriceUsd]);

  const priceUsd = feedPriceUsd > 0 ? feedPriceUsd : fallbackUsd;
  const priceBrl = priceUsd * (rate || 0);

  const { chartData } = useCryptoPriceChart(symbol, "7d", {
    basePrice: priceUsd,
    priceUpdatedAt: priceInfo?.lastUpdated,
    change24h: Number(priceInfo?.change24h) || 0,
  });


  const series = useMemo(() => {
    const points = chartData.map((p) => Number(p.price)).filter((v) => Number.isFinite(v));
    if (points.length > 1) {
      const step = Math.max(1, Math.floor(points.length / 24));
      return points.filter((_, i) => i % step === 0);
    }
    return [];
  }, [chartData]);

  const change = useMemo(() => {
    if (series.length > 1) {
      const first = series[0];
      return first ? ((series[series.length - 1] - first) / first) * 100 : 0;
    }
    return Number(info?.change24h) || 0;
  }, [series, info?.change24h]);

  const linePath = useMemo(
    () => generateSmoothPath(series.length > 1 ? series : [50, 50], svgWidth, svgHeight),
    [series],
  );

  const areaPath = useMemo(() => {
    if (!linePath.startsWith("M")) return "";
    return `${linePath} L ${svgWidth} ${svgHeight} L 0 ${svgHeight} Z`;
  }, [linePath]);

  useEffect(() => {
    if (compact) return;
    const path = linePathRef.current;
    const area = areaPathRef.current;
    if (!path || !area) return;

    const length = path.getTotalLength();
    path.style.transition = "none";
    path.style.strokeDasharray = `${length} ${length}`;
    path.style.strokeDashoffset = String(length);
    area.style.transition = "none";
    area.style.opacity = "0";
    path.getBoundingClientRect();
    path.style.transition = "stroke-dashoffset 0.8s ease-in-out, stroke 0.5s ease";
    path.style.strokeDashoffset = "0";
    area.style.transition = "opacity 0.8s ease-in-out 0.2s, fill 0.5s ease";
    area.style.opacity = "1";
  }, [linePath, compact]);

  const isPositive = change >= 0;
  const changeColorClass = isPositive ? "text-success" : "text-destructive";
  const strokeColor = isPositive ? "hsl(var(--success))" : "hsl(var(--destructive))";

  if (!symbol) return null;

  if (compact) {
    const hasHistory = series.length > 1;
    const actualChange = hasHistory && series[0] > 0 ? (series[series.length - 1] / series[0] - 1) * 100 : null;
    return (
      <div className="min-w-0 text-card-foreground">
        <p className="text-xs font-semibold text-foreground">{fillMessage(t("tokenStats.compactTitle"), displayAssetTicker(symbol))}</p>
        <div className="mt-2 grid min-w-0 grid-cols-1 gap-3">
          <div className="min-w-0">
            <p className="break-words text-lg font-semibold tabular-nums text-foreground">
              {priceBrl > 0 ? priceBrl.toLocaleString(numberLocale, { style: 'currency', currency: 'BRL', maximumFractionDigits: priceUsd < 1 ? 4 : 2 }) : t("market.quoteUnavailable")}
            </p>
            <p className={`mt-1 text-xs tabular-nums ${actualChange === null ? 'text-muted-foreground' : actualChange >= 0 ? 'text-success' : 'text-destructive'}`}>
              {actualChange === null ? t("tokenStats.historyUnavailable") : `${actualChange >= 0 ? '+' : ''}${actualChange.toFixed(2)}% · ${t("market.period7d")}`}
            </p>
          </div>
          {hasHistory && <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="none" className="h-28 w-full sm:h-32" aria-label={fillMessage(t("tokenStats.historyAria"), symbol)} role="img">
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity={0.4} />
                <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <path d={areaPath} fill={`url(#${gradientId})`} />
            <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full rounded-3xl border border-border bg-card p-4 text-card-foreground sm:p-6">
      <p className="mb-3 text-sm font-semibold leading-snug text-foreground">
        {fillMessage(t("tokenStats.summarySymbol7d"), displayAssetTicker(symbol))}
      </p>
      <div className="flex items-center justify-between gap-3">
        <div className="flex shrink-0 flex-col">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span className="whitespace-nowrap">{fillMessage(t("tokenStats.symbol7d"), displayAssetTicker(symbol))}</span>
            {/* Sem histórico real e sem variação do mercado, não mostra 0,00% como se o preço estivesse parado. */}
            {(series.length > 1 || info?.change24h != null) && <span className={`flex items-center whitespace-nowrap tabular-nums font-semibold ${changeColorClass}`}>
              {Math.abs(Number(change) || 0).toFixed(2)}%
              {isPositive ? <ArrowUp size={14} className="ml-1" /> : <ArrowDown size={14} className="ml-1" />}
            </span>}
          </div>
          <p className="mt-2 text-2xl font-bold whitespace-nowrap tabular-nums text-foreground sm:text-3xl">
            {(rate ? priceBrl : priceUsd).toLocaleString(numberLocale, {
              style: "currency",
              currency: rate ? "BRL" : "USD",
              minimumFractionDigits: 2,
              maximumFractionDigits: priceUsd < 1 ? 4 : 2,
            })}
          </p>
        </div>

        <div className={`h-16 min-w-0 flex-1 ${series.length > 1 ? "" : "invisible"}`}>
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="h-full w-full" preserveAspectRatio="none">
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity={0.4} />
                <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <path ref={areaPathRef} d={areaPath} fill={`url(#${gradientId})`} />
            <path
              ref={linePathRef}
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default TokenStatsWidget;
