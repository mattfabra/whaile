import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Landmark, ChevronRight } from "lucide-react";
import { useKaminoUsdc } from "@/hooks/rwa/useKaminoUsdc";
import { useOndoUsdyDR } from "@/hooks/rwa/useOndoUsdyDR";
import { useMapleSyrup } from "@/hooks/rwa/useMapleSyrup";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";

const fmt = (n: number, d = 2) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: d });

interface Row {
  key: string;
  name: string;
  tokenLabel: string;
  balance: number;
  apy: number;
  firstDepositAt: string | null;
  earningsUsd: number;
}

export const RealYieldBlock: React.FC = () => {
  const kamino = useKaminoUsdc();
  const ondoDR = useOndoUsdyDR();
  const maple = useMapleSyrup();
  const { rate: brlRate } = useUsdBrlRate();
  const navigate = useNavigate();

  const rows: Row[] = [];
  if (ondoDR.balance > 0) {
    rows.push({
      key: "ondo-dr",
      name: "Dólar Rendendo",
      tokenLabel: `${fmt(ondoDR.balance, 6)} USDY`,
      balance: ondoDR.balance,
      apy: ondoDR.apy,
      firstDepositAt: ondoDR.firstDepositAt,
      earningsUsd: ondoDR.earningsUsd,
    });
  }
  if (maple.balance > 0) {
    rows.push({
      key: "maple",
      name: "Crédito Privado Americano",
      tokenLabel: `${fmt(maple.balance, 6)} syrupUSDC`,
      balance: maple.balance,
      apy: maple.apy,
      firstDepositAt: maple.firstDepositAt,
      earningsUsd: maple.earningsUsd,
    });
  }
  // Legacy: só aparece se ainda houver saldo em Kamino USDC (produto descontinuado como Renda Real)
  if (kamino.balance > 0) {
    rows.push({
      key: "kamino",
      name: "Dólar Rendendo (Kamino - legado)",
      tokenLabel: `${fmt(kamino.balance, 6)} kUSDC`,
      balance: kamino.balance,
      apy: kamino.apy,
      firstDepositAt: kamino.firstDepositAt,
      earningsUsd: kamino.earningsUsd,
    });
  }

  if (rows.length === 0) return null;

  const fmtMoney = (usd: number) =>
    brlRate ? `R$ ${fmt(usd * brlRate)}` : `$ ${fmt(usd)}`;

  return (
    <Card
      className="bg-card shadow-md border-green-800/20 cursor-pointer hover:border-primary/40 transition-colors"
      onClick={() => navigate("/earn?tab=positions")}
      role="button"
      aria-label="Ver detalhes em Posições"
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-primary" />
            Renda Real
          </span>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.map((r) => {
          const days = r.firstDepositAt
            ? Math.max(0, (Date.now() - new Date(r.firstDepositAt).getTime()) / 86400000)
            : 0;
          const linearFallback = r.balance * (r.apy / 100) / 365 * days;
          const yieldUsd = r.earningsUsd > 0 ? r.earningsUsd : linearFallback;
          return (
            <div key={r.key} className="flex items-center justify-between rounded-lg border p-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">{r.name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {r.tokenLabel} • {r.apy}% a.a.
                </p>
                {yieldUsd > 0 && (
                  <p className="text-[11px] text-accent mt-0.5">
                    Rendimento: +{fmtMoney(yieldUsd)}
                  </p>
                )}
              </div>
              <div className="text-right shrink-0 ml-3">
                <p className="font-semibold text-sm">{fmtMoney(r.balance)}</p>
                {yieldUsd > 0 && (
                  <p className="text-xs text-accent">+{fmtMoney(yieldUsd)}</p>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};
