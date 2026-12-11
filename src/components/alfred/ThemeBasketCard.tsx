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

const shell =
  "agentic-user-pill mt-1 w-full min-w-0 max-w-full rounded-[22px] p-3";

function fmtAmt(n: number, digits = 4) {
  return n.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

function moneyBrl(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function parseDecimal(raw: string): number {
  const n = Number(String(raw).trim().replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

interface Props {
  theme: ThemeBasketDefinition;
}

export const ThemeBasketCard = React.memo(function ThemeBasketCard({ theme }: Props) {
  const { tokens, solBalance, isConnected, isLoadingBalance } = useUnifiedWallet();
  const { rate: usdBrl } = useUsdBrlRate();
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
      setError("Selecione ao menos um ativo do catálogo.");
      return;
    }
    if (next.length > THEME_BASKET_MAX_LEGS) {
      setError(
        `No máximo ${THEME_BASKET_MAX_LEGS} ativos por assinatura única (limite Jito).`,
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
      setError("Conecte a carteira e aguarde os saldos.");
      return;
    }
    if (!payWith) {
      setError("Sem saldo spendável na carteira para montar a cesta.");
      return;
    }
    if (!totalOk || totalNum <= 0) {
      setError(`Informe um total válido em ${paySymbol}.`);
      return;
    }
    if (!canSpendForBasket(totalNum, maxSpend, ready)) {
      setError(
        maxSpend > 0
          ? `${paySymbol} insuficiente (disponível p/ cesta ${fmtAmt(maxSpend)}).`
          : `Saldo de ${paySymbol} indisponível — cesta bloqueada.`,
      );
      return;
    }
    if (rows.length < 1) {
      setError("Selecione ao menos um ativo.");
      return;
    }
    if (rows.length > THEME_BASKET_MAX_LEGS) {
      setError(
        `No máximo ${THEME_BASKET_MAX_LEGS} ativos por assinatura única (limite Jito).`,
      );
      return;
    }
    if (!sumOk) {
      setError(`Os pesos precisam somar 100% (agora ${sumPct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%).`);
      return;
    }
    if (rows.some((r) => r.asset.symbol.toUpperCase() === paySymbol.toUpperCase())) {
      setError(`Remova ${paySymbol} da cesta ou escolha outra moeda de pagamento.`);
      return;
    }
    setStep("preview");
  };

  const propose = () => {
    setError(null);
    if (!payWith || !canSpendForBasket(totalNum, maxSpend, ready)) {
      setError(`Saldo de ${paySymbol} insuficiente na leitura atual.`);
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
    const summary = `Cesta ${theme.label}: ${fmtAmt(totalNum)} ${paySymbol} → ${legs
      .map((l) => `${l.symbol} ${l.weightPct}%`)
      .join(" · ")}`;
    const proposal: ConfirmationData = {
      type: "confirmation_required",
      operation: "theme_basket",
      summary,
      message: "Nada roda sem a sua aprovação na carteira.",
      fromToken: paySymbol,
      amount: totalNum,
      details: {
        tema: theme.label,
        pagarCom: paySymbol,
        fromMint: payMint || "",
        total: `${fmtAmt(totalNum)} ${paySymbol}`,
        // pernas/legsJson: execução + drawer estruturado (legsJson não aparece na UI)
        pernas: legs
          .map((l) => `${l.symbol} ${l.weightPct}% (~${fmtAmt(l.fromAmount)} ${paySymbol})`)
          .join("; "),
        legsJson: JSON.stringify(legs),
        assinatura: "única (signAll + Jito)",
        aviso: "Criptoativos podem perder todo o valor.",
      },
    };
    window.dispatchEvent(new CustomEvent("whaile-banker-propose", { detail: proposal }));
  };

  return (
    <section aria-label={`Cesta temática ${theme.label}`} className={shell}>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Separei o que a Whaile já negocia nesse tema. Opinião da whaile IA — não é recomendação.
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
                    aria-label={`Incluir ${asset.symbol}`}
                  />
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-border/60"
                    style={{ background: color }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate text-foreground">
                    {asset.symbol}
                    <span className="text-muted-foreground"> · {asset.name}</span>
                  </span>
                  {on && mode === "custom" ? (
                    <label className="flex items-center gap-0.5 text-muted-foreground">
                      <input
                        inputMode="decimal"
                        value={String(pct)}
                        onChange={(e) => setCustomPct(asset.symbol, e.target.value)}
                        className="h-7 w-14 rounded-md border border-border bg-background px-1.5 text-right text-xs tabular-nums text-foreground"
                        aria-label={`Porcentagem de ${asset.symbol}`}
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
            Soma: {sumPct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
            {!sumOk ? " — precisa 100%" : ""}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              Pagar com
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
                {!spendOptions.length && <option value="">Sem saldo</option>}
                {spendOptions.map((o) => (
                  <option key={o.mint} value={o.mint}>
                    {o.symbol}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              Total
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
                Igual
              </Button>
              <Button
                type="button"
                variant={mode === "custom" ? "secondary" : "ghost"}
                size="sm"
                className="h-8 px-2 text-xs"
                onClick={() => setModeAndWeights("custom")}
              >
                Personalizado
              </Button>
            </div>
          </div>

          <p className="mt-2 text-[10px] text-muted-foreground">
            Disponível p/ cesta:{" "}
            {ready && payWith ? `${fmtAmt(maxSpend)} ${paySymbol}` : "aguardando saldos"}
            {usdBrl && paySymbol === "USDC" && totalOk
              ? ` · ~${moneyBrl(totalNum * usdBrl)}`
              : ""}
          </p>

          {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

          <Button type="button" className="mt-3 w-full" onClick={goPreview}>
            Continuar
          </Button>
        </>
      ) : (
        <>
          <p className="mt-2 text-xs text-muted-foreground">
            Pagar com <span className="font-medium text-foreground">{paySymbol}</span>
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
                  {r.asset.symbol}
                  <span className="text-muted-foreground"> · {r.pct}%</span>
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  ~{fmtAmt(r.fromAmount)} {paySymbol}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
            Cotação na assinatura. Uma aprovação assina todas as pernas (+ tip Jito). Taxas de rede
            e tip aplicam; precisa de SOL livre para fees. Criptoativos podem perder todo o valor.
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
              Voltar
            </Button>
            <Button type="button" className="flex-1" onClick={propose}>
              Revisar e assinar
            </Button>
          </div>
        </>
      )}
    </section>
  );
});
ThemeBasketCard.displayName = "ThemeBasketCard";
