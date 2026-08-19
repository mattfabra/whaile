import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck, ChevronRight } from "lucide-react";
import { useProtectedRwa } from "@/hooks/rwa/useProtectedRwa";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";

const fmt = (n: number, d = 2) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: d });

export const ProtectedInvestmentBlock: React.FC = () => {
  const { balance, firstDepositAt, apy } = useProtectedRwa();
  const { rate: brlRate } = useUsdBrlRate();
  const navigate = useNavigate();

  if (!balance || balance <= 0) return null;

  const days = firstDepositAt
    ? Math.max(0, (Date.now() - new Date(firstDepositAt).getTime()) / 86400000)
    : 0;
  const yieldUsd = balance * (apy / 100) / 365 * days;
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
            <ShieldCheck className="h-4 w-4 text-primary" />
            Investimento Protegido
          </span>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between rounded-lg border p-3">
          <div className="min-w-0">
            <p className="font-medium text-sm">Investimento Protegido</p>
            <p className="text-xs text-muted-foreground truncate">
              {fmt(balance, 6)} USDC • {apy}% a.a.
            </p>
            {yieldUsd > 0 && (
              <p className="text-[11px] text-success mt-0.5">
                Rendimento: +{fmtMoney(yieldUsd)}
              </p>
            )}
          </div>
          <div className="text-right shrink-0 ml-3">
            <p className="font-semibold text-sm">{fmtMoney(balance)}</p>
            {yieldUsd > 0 && (
              <p className="text-xs text-success">+{fmtMoney(yieldUsd)}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
