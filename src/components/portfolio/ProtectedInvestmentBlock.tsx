import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck, ChevronRight } from "lucide-react";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";

const fmt = (n: number, d = 2) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: Math.min(2, d), maximumFractionDigits: d });

export const ProtectedInvestmentBlock: React.FC = () => {
  const { rwaPositions, brlRate } = usePositionsSnapshot();
  const navigate = useNavigate();
  const position = rwaPositions.find((item) => item.productKey === "protected");
  const balance = position?.balance ?? 0;
  const apy = position?.apy ?? 0;
  const currentValueUsd = position?.currentValueUsd ?? balance;
  const yieldUsd = position?.yieldUsd ?? 0;

  if (!balance || balance <= 0) return null;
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
            <p className="font-semibold text-sm">{fmtMoney(currentValueUsd)}</p>
            {yieldUsd > 0 && (
              <p className="text-xs text-success">+{fmtMoney(yieldUsd)}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
