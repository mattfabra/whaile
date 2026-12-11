import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { availableUsdc, canInvestUsdc } from "@/components/earn/rwa/investBalance";
import {
  catalogWeights,
  redistributeWeights,
  type ThemeBasketDefinition,
  type ThemeBasketAsset,
} from "@/lib/theme/themeBasketCatalog";
import type { ConfirmationData } from "@/hooks/useAlfredChat";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";

const shell =
  "agentic-user-pill mt-1 w-full min-w-0 max-w-full rounded-[22px] p-3";

const BAR_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-2, var(--primary)))",
  "hsl(var(--chart-3, var(--muted-foreground)))",
  "hsl(var(--chart-4, var(--accent)))",
  "hsl(var(--chart-5, var(--secondary-foreground)))",
];

function moneyUsdc(n: number) {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function moneyBrl(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

interface Props {
  theme: ThemeBasketDefinition;
}

export const ThemeBasketCard = React.memo(function ThemeBasketCard({ theme }: Props) {
  const { tokens, isConnected, isLoadingBalance } = useUnifiedWallet();
  const { rate: usdBrl } = useUsdBrlRate();
  const usdcBal = availableUsdc(tokens || []);
  const ready = isConnected && !isLoadingBalance;

  const [step, setStep] = useState<"allocate" | "preview">("allocate");
  const [mode, setMode] = useState<"equal" | "custom">("custom");
  const [enabled, setEnabled] = useState<string[]>(() =>
    Object.keys(catalogWeights(theme.assets)),
  );
  const [weights, setWeights] = useState<Record<string, number>>(() =>
    catalogWeights(theme.assets),
  );
  const [totalUsdc, setTotalUsdc] = useState("100");
  const [error, setError] = useState<string | null>(null);

  const totalNum = Number(String(totalUsdc).replace(",", "."));
  const totalOk = Number.isFinite(totalNum) && totalNum > 0;

  const rows = useMemo(() => {
    return enabled
      .map((symbol) => {
        const asset = theme.assets.find((a) => a.symbol === symbol);
        if (!asset) return null;
        const pct = weights[symbol] ?? 0;
        const usdc = totalOk ? (totalNum * pct) / 100 : 0;
        return { asset, pct, usdc };
      })
      .filter(Boolean) as Array<{ asset: ThemeBasketAsset; pct: number; usdc: number }>;
  }, [enabled, weights, theme.assets, totalOk, totalNum]);

  const toggle = (symbol: string) => {
    setError(null);
    const next = enabled.includes(symbol)
      ? enabled.filter((s) => s !== symbol)
      : [...enabled, symbol];
    if (!next.length) {
      setError("Selecione ao menos um ativo do catálogo.");
      return;
    }
    setEnabled(next);
    setWeights((prev) => redistributeWeights(prev, next, mode));
  };

  const setModeAndWeights = (next: "equal" | "custom") => {
    setMode(next);
    setWeights((prev) => redistributeWeights(prev, enabled, next));
  };

  const goPreview = () => {
    setError(null);
    if (!ready) {
      setError("Conecte a carteira e aguarde os saldos.");
      return;
    }
    if (!totalOk || totalNum < 1) {
      setError("Informe um total em USDC válido (mín. 1).");
      return;
    }
    if (!canInvestUsdc(totalNum, usdcBal, ready)) {
      setError(
        usdcBal > 0
          ? `USDC insuficiente (disponível ${moneyUsdc(usdcBal)}).`
          : "Saldo USDC canônico indisponível — não dá pra montar a cesta.",
      );
      return;
    }
    if (rows.length < 1) {
      setError("Selecione ao menos um ativo.");
      return;
    }
    const sumPct = rows.reduce((a, r) => a + r.pct, 0);
    if (sumPct < 99 || sumPct > 101) {
      setError("Os pesos precisam somar 100%.");
      return;
    }
    setStep("preview");
  };

  const propose = () => {
    setError(null);
    if (!canInvestUsdc(totalNum, usdcBal, ready)) {
      setError("Saldo USDC insuficiente na leitura atual.");
      return;
    }
    const legs = rows.map((r) => ({
      symbol: r.asset.symbol,
      mint: r.asset.mint,
      weightPct: r.pct,
      usdcAmount: Number(r.usdc.toFixed(6)),
    }));
    const summary = `Cesta ${theme.label}: ${moneyUsdc(totalNum)} USDC → ${legs
      .map((l) => `${l.symbol} ${l.weightPct}%`)
      .join(" · ")}`;
    const proposal: ConfirmationData = {
      type: "confirmation_required",
      operation: "theme_basket",
      summary,
      message:
        "Revise a cesta e assine. Cada perna é um swap USDC → ativo; nada roda sozinho.",
      fromToken: "USDC",
      amount: totalNum,
      details: {
        tema: theme.label,
        totalUSDC: moneyUsdc(totalNum),
        pernas: legs.map((l) => `${l.symbol} ${l.weightPct}% (~${moneyUsdc(l.usdcAmount)} USDC)`).join("; "),
        legsJson: JSON.stringify(legs),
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
                  background: BAR_COLORS[i % BAR_COLORS.length],
                }}
              />
            ))}
          </div>

          <ul className="mt-3 space-y-2">
            {theme.assets.map((asset) => {
              const on = enabled.includes(asset.symbol);
              const pct = weights[asset.symbol] ?? 0;
              return (
                <li key={asset.symbol} className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggle(asset.symbol)}
                    className="h-4 w-4 accent-primary"
                    aria-label={`Incluir ${asset.symbol}`}
                  />
                  <span className="min-w-0 flex-1 truncate text-foreground">
                    {asset.symbol}
                    <span className="text-muted-foreground"> · {asset.name}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {on ? `${pct}%` : "—"}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              Total USDC
              <input
                inputMode="decimal"
                value={totalUsdc}
                onChange={(e) => setTotalUsdc(e.target.value)}
                className="h-8 w-24 rounded-md border border-border bg-background px-2 text-right text-xs text-foreground"
              />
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
            Disponível: {ready ? `${moneyUsdc(usdcBal)} USDC` : "aguardando saldos"}
            {usdBrl ? ` · ~${moneyBrl(totalOk ? totalNum * usdBrl : 0)}` : ""}
          </p>

          {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

          <Button type="button" className="mt-3 w-full" onClick={goPreview}>
            Continuar
          </Button>
        </>
      ) : (
        <>
          <ul className="mt-3 divide-y divide-border text-xs">
            {rows.map((r) => (
              <li key={r.asset.symbol} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0 truncate text-foreground">
                  {r.asset.symbol}
                  <span className="text-muted-foreground"> · {r.pct}%</span>
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  ~{moneyUsdc(r.usdc)} USDC
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
            Cotação e quantidade estimada são confirmadas na assinatura. Taxas de rede e spread
            Jupiter/Titan aplicam. Criptoativos podem perder todo o valor.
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
