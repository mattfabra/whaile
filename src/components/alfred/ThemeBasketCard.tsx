import { displayAssetTicker } from "@/lib/assetDisplay";
import React, { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import {
  catalogWeights,
  redistributeWeights,
  THEME_BASKET_MAX_LEGS,
  type ThemeBasketDefinition,
  type ThemeBasketAsset,
} from "@/lib/theme/themeBasketCatalog";
import { themeBasketBrandColor } from "@/lib/theme/themeBasketColors";
import {
  canSpendForBasket,
  defaultSpendOption,
  listSpendOptions,
  maxSpendForBasket,
  type SpendOption,
} from "@/lib/theme/themeBasketSpend";
import type { ConfirmationData } from "@/hooks/useAlfredChat";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage, intlLocale } from "@/lib/i18n/messages";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { alfredTF } from "@/lib/i18n/alfredLocale";

const shell =
  "agentic-user-pill mt-1 w-full min-w-0 max-w-full rounded-[22px] p-3";

function fmtAmt(n: number, digits = 4, localeTag = "pt-BR") {
  return n.toLocaleString(localeTag, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

function moneyBrl(n: number, localeTag = "pt-BR") {
  return n.toLocaleString(localeTag, { style: "currency", currency: "BRL" });
}

function parseDecimal(raw: string): number {
  const n = Number(String(raw).trim().replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

interface Props {
  theme: ThemeBasketDefinition;
}

export const ThemeBasketCard = React.memo(function ThemeBasketCard({ theme }: Props) {
  const { t, locale } = useLanguage();
  const { tokens, solBalance, isConnected, isLoadingBalance } = useUnifiedWallet();
  const { rate: usdBrl } = useUsdBrlRate();
  const { getPriceBySymbol } = useCryptoPrices();
  const ready = isConnected && !isLoadingBalance;

  const spendOptions = useMemo(
    () => listSpendOptions(solBalance, tokens || []),
    [solBalance, tokens],
  );

  const [step, setStep] = useState<"allocate" | "preview">("allocate");
  const [mode, setMode] = useState<"equal" | "custom">("custom");
  const [enabled, setEnabled] = useState<string[]>(() =>
    Object.keys(catalogWeights(theme.assets)),
  );
  const [weights, setWeights] = useState<Record<string, number>>(() =>
    catalogWeights(theme.assets),
  );
  const [payWith, setPayWith] = useState<SpendOption | null>(null);
  const [totalRaw, setTotalRaw] = useState("100");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!payWith || !spendOptions.some((o) => o.mint === payWith.mint)) {
      setPayWith(defaultSpendOption(spendOptions));
    }
  }, [spendOptions, payWith]);

  const paySymbol = payWith?.symbol || "USDC";
  const payMint = payWith?.mint;
  const maxSpend = payWith
    ? maxSpendForBasket(payWith.symbol, payWith.mint, solBalance, tokens || [])
    : 0;

  const totalNum = parseDecimal(totalRaw);
  const totalOk = Number.isFinite(totalNum) && totalNum > 0;

  const rows = useMemo(() => {
    return enabled
      .map((symbol) => {
        const asset = theme.assets.find((a) => a.symbol === symbol);
        if (!asset) return null;
        const pct = weights[symbol] ?? 0;
        const fromAmount = totalOk ? (totalNum * pct) / 100 : 0;
        return { asset, pct, fromAmount };
      })
      .filter(Boolean) as Array<{ asset: ThemeBasketAsset; pct: number; fromAmount: number }>;
  }, [enabled, weights, theme.assets, totalOk, totalNum]);

  const sumPct = rows.reduce((a, r) => a + r.pct, 0);
  const sumOk = sumPct >= 99.5 && sumPct <= 100.5;

  const toggle = (symbol: string) => {
    setError(null);
    const next = enabled.includes(symbol)
      ? enabled.filter((s) => s !== symbol)
      : [...enabled, symbol];
    if (!next.length) {
      setError(t("basket.pickOne"));
      return;
    }
    if (next.length > THEME_BASKET_MAX_LEGS) {
      setError(
        alfredTF("basket.maxLegs", [THEME_BASKET_MAX_LEGS], locale),
      );
      return;
    }
    setEnabled(next);
    setWeights((prev) => redistributeWeights(prev, next, mode));
  };

  const setModeAndWeights = (next: "equal" | "custom") => {
    setMode(next);
    setWeights((prev) => redistributeWeights(prev, enabled, next));
  };

  const setCustomPct = (symbol: string, raw: string) => {
    setError(null);
    setMode("custom");
    if (raw.trim() === "") {
      setWeights((prev) => ({ ...prev, [symbol]: 0 }));
      return;
    }
    const n = parseDecimal(raw);
    if (!Number.isFinite(n)) return;
    const clamped = Math.max(0, Math.min(100, Math.round(n * 10) / 10));
    setWeights((prev) => ({ ...prev, [symbol]: clamped }));
  };

  const goPreview = () => {
    setError(null);
    if (!ready) {
      setError(t("basket.connect"));
      return;
    }
    if (!payWith) {
      setError(t("basket.noSpend"));
      return;
    }
    if (!totalOk || totalNum <= 0) {
      setError(alfredTF("basket.invalidTotal", [paySymbol], locale));
      return;
    }
    if (!canSpendForBasket(totalNum, maxSpend, ready)) {
      setError(
        maxSpend > 0
          ? alfredTF("basket.insufficient", [paySymbol, fmtAmt(maxSpend, 4, intlLocale(locale))], locale)
          : alfredTF("basket.blocked", [paySymbol], locale),
      );
      return;
    }
    if (rows.length < 1) {
      setError(t("basket.pickAsset"));
      return;
    }
    if (rows.length > THEME_BASKET_MAX_LEGS) {
      setError(
        alfredTF("basket.maxLegs", [THEME_BASKET_MAX_LEGS], locale),
      );
      return;
    }
    if (!sumOk) {
      setError(alfredTF("basket.sumWeights", [sumPct.toLocaleString(intlLocale(locale), { maximumFractionDigits: 1 })], locale));
      return;
    }
    if (rows.some((r) => r.asset.symbol.toUpperCase() === paySymbol.toUpperCase())) {
      setError(alfredTF("basket.removePay", [paySymbol], locale));
      return;
    }
    setStep("preview");
  };

  const propose = () => {
    setError(null);
    if (!payWith || !canSpendForBasket(totalNum, maxSpend, ready)) {
      setError(alfredTF("basket.insufficientNow", [paySymbol], locale));
      return;
    }
    const legs = rows.map((r) => ({
      symbol: r.asset.symbol,
      mint: r.asset.mint,
      weightPct: r.pct,
      fromAmount: Number(r.fromAmount.toFixed(8)),
      // compat legado
      usdcAmount: paySymbol === "USDC" ? Number(r.fromAmount.toFixed(6)) : undefined,
    }));
    const legsLabel = legs.map((l) => `${l.symbol} ${l.weightPct}%`).join(" · ");
    const summary = alfredTF(
      "basket.summary",
      [theme.label, fmtAmt(totalNum, 4, intlLocale(locale)), paySymbol, legsLabel],
      locale,
    );
    const proposal: ConfirmationData = {
      type: "confirmation_required",
      operation: "theme_basket",
      summary,
      message: t("basket.approveMsg"),
      fromToken: paySymbol,
      amount: totalNum,
      details: {
        tema: theme.label,
        pagarCom: paySymbol,
        fromMint: payMint || "",
        total: `${fmtAmt(totalNum, 4, intlLocale(locale))} ${paySymbol}`,
        // pernas/legsJson: execução + drawer estruturado (legsJson não aparece na UI)
        pernas: legs
          .map((l) => `${l.symbol} ${l.weightPct}% (~${fmtAmt(l.fromAmount, 4, intlLocale(locale))} ${paySymbol})`)
          .join("; "),
        legsJson: JSON.stringify(legs),
        assinatura: t("basket.signOnce"),
        aviso: t("basket.cryptoRisk"),
      },
    };
    window.dispatchEvent(new CustomEvent("whaile-banker-propose", { detail: proposal }));
  };

  return (
    <section aria-label={alfredTF("basket.themeAria", [theme.label], locale)} className={shell}>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {t("basket.opinion")}
      </p>
      <h3 className="mt-2 text-sm font-semibold text-foreground">{theme.label}</h3>

      {step === "allocate" ? (
        <>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            {rows.map((r, i) => (
              <span
                key={r.asset.symbol}
                className="block h-full"
                style={{
                  width: `${r.pct}%`,
                  background: themeBasketBrandColor(r.asset.symbol, i),
                }}
              />
            ))}
          </div>

          <ul className="mt-3 space-y-2">
            {theme.assets.map((asset, i) => {
              const on = enabled.includes(asset.symbol);
              const pct = weights[asset.symbol] ?? 0;
              const color = themeBasketBrandColor(asset.symbol, i);
              return (
                <li key={asset.symbol} className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggle(asset.symbol)}
                    className="h-4 w-4 accent-primary"
                    aria-label={alfredTF("basket.includeAria", [displayAssetTicker(asset.symbol)], locale)}
                  />
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-border/60"
                    style={{ background: color }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate text-foreground">
                    {displayAssetTicker(asset.symbol)}
                    <span className="text-muted-foreground"> · {asset.name}</span>
                    {(() => {
                      const px = getPriceBySymbol(asset.symbol);
                      if (!px) return null;
                      const pct = (n: number | null | undefined) =>
                        n != null && Number.isFinite(n)
                          ? `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`
                          : null;
                      const compact = (n: number) =>
                        Number.isFinite(n) && n > 0
                          ? n >= 1e9
                            ? `${(n / 1e9).toFixed(1)}B`
                            : n >= 1e6
                              ? `${(n / 1e6).toFixed(1)}M`
                              : n >= 1e3
                                ? `${(n / 1e3).toFixed(0)}K`
                                : String(Math.round(n))
                          : null;
                      const c7 = pct(px.change7d ?? null);
                      const c24 = !c7 ? pct(px.change24h) : null;
                      const c30 = pct(px.change30d ?? null);
                      const vol = compact(px.volume24h);
                      const mcap = compact(px.marketCap);
                      if (!c7 && !c24 && !c30 && !vol && !mcap) return null;
                      const asOf = px.lastUpdated
                        ? new Date(px.lastUpdated).toLocaleTimeString(intlLocale(locale), {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—";
                      return (
                        <span className="mt-0.5 block text-[10px] tabular-nums text-muted-foreground">
                          {[
                            c7 && fillMessage(t("basket.chg7d"), c7),
                            c24 && fillMessage(t("basket.chg24h"), c24),
                            c30 && fillMessage(t("basket.chg30d"), c30),
                            vol && fillMessage(t("basket.vol"), vol),
                            mcap && fillMessage(t("basket.mcap"), mcap),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                          <span className="opacity-70">
                            {" "}
                            · {fillMessage(t("basket.marketSource"), asOf)}
                          </span>
                        </span>
                      );
                    })()}
                  </span>
                  {on && mode === "custom" ? (
                    <label className="flex items-center gap-0.5 text-muted-foreground">
                      <input
                        inputMode="decimal"
                        value={String(pct)}
                        onChange={(e) => setCustomPct(asset.symbol, e.target.value)}
                        className="h-7 w-14 rounded-md border border-border bg-background px-1.5 text-right text-xs tabular-nums text-foreground"
                        aria-label={alfredTF("basket.pctAria", [displayAssetTicker(asset.symbol)], locale)}
                      />
                      %
                    </label>
                  ) : (
                    <span className="tabular-nums text-muted-foreground">
                      {on ? `${pct}%` : "—"}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>

          <p
            className={`mt-1 text-[10px] tabular-nums ${sumOk ? "text-muted-foreground" : "text-destructive"}`}
          >
            {alfredTF("basket.sum", [sumPct.toLocaleString(intlLocale(locale), { maximumFractionDigits: 1 })], locale)}
            {!sumOk ? t("basket.need100") : ""}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {t("basket.payWith")}
              <select
                value={payWith?.mint || ""}
                onChange={(e) => {
                  const next = spendOptions.find((o) => o.mint === e.target.value) || null;
                  setPayWith(next);
                  setError(null);
                }}
                disabled={!spendOptions.length}
                className="h-8 max-w-[7.5rem] rounded-md border border-border bg-background px-2 text-xs text-foreground"
              >
                {!spendOptions.length && <option value="">{t("basket.noBalance")}</option>}
                {spendOptions.map((o) => (
                  <option key={o.mint} value={o.mint}>
                    {displayAssetTicker(o.symbol)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {t("basket.total")}
              <input
                inputMode="decimal"
                value={totalRaw}
                onChange={(e) => setTotalRaw(e.target.value)}
                className="h-8 w-24 rounded-md border border-border bg-background px-2 text-right text-xs text-foreground"
              />
              <span className="tabular-nums">{paySymbol}</span>
            </label>
            <div className="ml-auto flex gap-1">
              <Button
                type="button"
                variant={mode === "equal" ? "secondary" : "ghost"}
                size="sm"
                className="h-8 px-2 text-xs"
                onClick={() => setModeAndWeights("equal")}
              >
                {t("basket.equal")}
              </Button>
              <Button
                type="button"
                variant={mode === "custom" ? "secondary" : "ghost"}
                size="sm"
                className="h-8 px-2 text-xs"
                onClick={() => setModeAndWeights("custom")}
              >
                {t("basket.custom")}
              </Button>
            </div>
          </div>

          <p className="mt-2 text-[10px] text-muted-foreground">
            {t("basket.available")}{" "}
            {ready && payWith ? `${fmtAmt(maxSpend, 4, intlLocale(locale))} ${paySymbol}` : t("basket.awaitingBalances")}
            {usdBrl && paySymbol === "USDC" && totalOk
              ? ` · ~${moneyBrl(totalNum * usdBrl, intlLocale(locale))}`
              : ""}
          </p>

          {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

          <Button type="button" className="mt-3 w-full" onClick={goPreview}>
            {t("basket.continue")}
          </Button>
        </>
      ) : (
        <>
          <p className="mt-2 text-xs text-muted-foreground">
            {t("basket.payPreview")} <span className="font-medium text-foreground">{paySymbol}</span>
            {" · "}
            total {fmtAmt(totalNum)} {paySymbol}
          </p>
          <ul className="mt-3 divide-y divide-border text-xs">
            {rows.map((r, i) => (
              <li key={r.asset.symbol} className="flex items-center justify-between gap-2 py-2">
                <span className="flex min-w-0 items-center gap-2 truncate text-foreground">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: themeBasketBrandColor(r.asset.symbol, i) }}
                    aria-hidden="true"
                  />
                  {displayAssetTicker(r.asset.symbol)}
                  <span className="text-muted-foreground"> · {r.pct}%</span>
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  ~{fmtAmt(r.fromAmount)} {paySymbol}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
            {t("basket.quoteNote")}
          </p>
          {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              variant="ghost"
              className="flex-1"
              onClick={() => {
                setError(null);
                setStep("allocate");
              }}
            >
              {t("basket.back")}
            </Button>
            <Button type="button" className="flex-1" onClick={propose}>
              {t("basket.reviewSign")}
            </Button>
          </div>
        </>
      )}
    </section>
  );
});
ThemeBasketCard.displayName = "ThemeBasketCard";
