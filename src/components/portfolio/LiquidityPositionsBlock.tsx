import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Droplets, ChevronRight } from "lucide-react";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { OutOfRangeNotice } from "@/components/liquidity/OutOfRangeNotice";
import { useLanguage } from "@/contexts/LanguageContext";

const fmt = (n: number, d = 4) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: Math.min(2, d), maximumFractionDigits: d });

export const LiquidityPositionsBlock: React.FC = () => {  const { t } = useLanguage();

  const { liquidityPositions, solPrice, isReady, isDiscoveringLiquidity } = usePositionsSnapshot();
  const { rate: brlRate } = useUsdBrlRate();
  const navigate = useNavigate();

  // Hard cap on skeleton time — never show eternal loading.
  const [skeletonExpired, setSkeletonExpired] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSkeletonExpired(true), 2500);
    return () => clearTimeout(t);
  }, []);

  const tokenUsd = (sym: string, amt: number) => (sym === "SOL" ? amt * (solPrice ?? 0) : amt);
  const fmtMoney = (usd: number) =>
    brlRate ? `R$ ${fmt(usd * brlRate, 2)}` : `$ ${fmt(usd, 2)}`;

  const goToPositions = () => navigate("/earn?tab=positions");

  // While first discovery is running and we have nothing yet, render a compact skeleton
  // so users don't perceive the block "appearing and disappearing".
  if (liquidityPositions.length === 0 || (!isReady && !skeletonExpired)) {
    if ((isDiscoveringLiquidity || !isReady) && !skeletonExpired) {
      return (
        <Card className="bg-card shadow-md border-green-800/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Droplets className="h-4 w-4 text-primary" />
              {t("portfolio.myLiquidityPositions")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Skeleton className="h-14 w-full rounded-lg" />
          </CardContent>
        </Card>
      );
    }
    return null;
  }

  return (
    <Card
      className="bg-card shadow-md border-green-800/20 cursor-pointer hover:border-primary/40 transition-colors"
      onClick={goToPositions}
      role="button"
      aria-label={t("portfolio.viewPositionsAria")}
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-primary" />
            {t("portfolio.myLiquidityPositions")}
          </span>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {liquidityPositions.map((p) => {
          // Rendimento real = somente taxas acumuladas na pool (igual à aba Posições).
          const earningsUsd =
            tokenUsd(p.tokenASymbol, p.earningsA) + tokenUsd(p.tokenBSymbol, p.earningsB);
          // Vale hoje = tokens na pool + taxas acumuladas (ambos saem no resgate).
          const currentUsd =
            tokenUsd(p.tokenASymbol, p.currentA) + tokenUsd(p.tokenBSymbol, p.currentB) + earningsUsd;
          const hasEarnings = earningsUsd > 0;


          return (
            <div key={p.id} className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="font-medium text-sm">
                  {t("portfolio.liquidityLabel")} {p.tokenASymbol}/{p.tokenBSymbol}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {fmt(p.currentA)} {p.tokenASymbol} + {fmt(p.currentB)} {p.tokenBSymbol}
                </p>
                {hasEarnings && (
                  <p className="text-[11px] text-success mt-0.5">
                    {t("portfolio.yieldLabel")}: +{fmt(p.earningsA, 6)} {p.tokenASymbol} • +{fmt(p.earningsB, 6)} {p.tokenBSymbol}
                  </p>
                )}
              </div>
              <div className="text-right shrink-0 ml-3">
                <p className="font-semibold text-sm">{fmtMoney(currentUsd)}</p>
                <p className={`text-xs ${hasEarnings ? "text-success" : "text-muted-foreground"}`}>
                  {hasEarnings ? `+${fmtMoney(earningsUsd)}` : t("portfolio.yieldZero")}
                </p>
              </div>
              </div>
              {p.outOfRange && <OutOfRangeNotice compact />}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};
