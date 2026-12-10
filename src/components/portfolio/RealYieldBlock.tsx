import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Landmark, ChevronRight } from "lucide-react";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { useLanguage } from "@/contexts/LanguageContext";

const fmt = (n: number, d = 2) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: Math.min(2, d), maximumFractionDigits: d });

const PRODUCT_LABEL: Record<string, string> = {
  "ondo-dr": "Dólar Rendendo",
  maple: "Crédito Privado Americano",
  kamino: "Dólar Rendendo (Kamino - legado)",
  gold: "Ouro Digital",
};

/**
 * Bloco "Renda Real" do Personal Portfolio.
 * Lê exatamente os mesmos números da aba Posições (usePositionsSnapshot),
 * evitando divergência entre as duas telas: valor de mercado atual e
 * variação real com sinal (mercado − investido).
 */
export const RealYieldBlock: React.FC = () => {  const { t } = useLanguage();

  const { rwaPositions, brlRate } = usePositionsSnapshot();
  const navigate = useNavigate();

  const rows = rwaPositions.filter(
    (p) => PRODUCT_LABEL[p.productKey] && (p.currentValueUsd > 0 || p.balance > 0)
  );

  if (rows.length === 0) return null;

  const fmtMoney = (usd: number) =>
    brlRate ? `R$ ${fmt(usd * brlRate)}` : `$ ${fmt(usd)}`;

  const fmtSigned = (usd: number) => {
    const v = brlRate ? usd * brlRate : usd;
    const prefix = v >= 0 ? "+" : "-";
    const unit = brlRate ? "R$" : "$";
    return `${prefix}${unit} ${fmt(Math.abs(v), 4)}`;
  };

  return (
    <Card
      className="bg-card shadow-md border-green-800/20 cursor-pointer hover:border-primary/40 transition-colors"
      onClick={() => navigate("/earn?tab=positions")}
      role="button"
      aria-label={t("portfolio.viewPositionsAria")}
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-primary" />
            {t("earn.rwa")}
          </span>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.map((r) => {
          const positive = r.yieldUsd >= 0;
          return (
            <div key={r.id} className="flex items-center justify-between rounded-lg border p-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">{PRODUCT_LABEL[r.productKey]}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {fmt(r.balance, 6)} {r.asset} • {Number.isFinite(r.apy) ? `${r.apy}% ${t("common.perYear")}` : t("portfolio.rateUnavailable")}
                </p>
                <p
                  className={`text-[11px] mt-0.5 ${!Number.isFinite(r.yieldUsd) ? "text-muted-foreground" : positive ? "text-success" : "text-destructive"}`}
                >
                  Variação: {Number.isFinite(r.yieldUsd) ? fmtSigned(r.yieldUsd) : t("common.unavailable")}
                </p>
              </div>
              <div className="text-right shrink-0 ml-3">
                <p className="font-semibold text-sm">{fmtMoney(r.currentValueUsd)}</p>
                <p className={`text-xs ${!Number.isFinite(r.yieldUsd) ? "text-muted-foreground" : positive ? "text-success" : "text-destructive"}`}>
                  {Number.isFinite(r.yieldUsd) ? fmtSigned(r.yieldUsd) : t("common.unavailable")}
                </p>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};
