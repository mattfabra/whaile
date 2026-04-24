import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Droplets } from "lucide-react";
import { useEarnPositions } from "@/hooks/useEarnPositions";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";

const fmt = (n: number, d = 4) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: d });

export const LiquidityPositionsBlock: React.FC = () => {
  const { liquidityPositions, solPrice } = useEarnPositions();
  const { rate: brlRate } = useUsdBrlRate();

  if (!liquidityPositions || liquidityPositions.length === 0) return null;

  const tokenUsd = (sym: string, amt: number) => (sym === "SOL" ? amt * solPrice : amt);
  const fmtMoney = (usd: number) =>
    brlRate ? `R$ ${fmt(usd * brlRate, 2)}` : `$ ${fmt(usd, 2)}`;

  return (
    <Card className="bg-card shadow-md border-green-800/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Droplets className="h-4 w-4 text-primary" />
          Minhas Posições de Liquidez
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {liquidityPositions.map((p) => {
          const currentUsd =
            tokenUsd(p.tokenASymbol, p.currentA) + tokenUsd(p.tokenBSymbol, p.currentB);
          const investedUsd =
            tokenUsd(p.tokenASymbol, p.depositedA) + tokenUsd(p.tokenBSymbol, p.depositedB);
          const earningsUsd = Math.max(0, currentUsd - investedUsd);

          return (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-lg border p-3"
            >
              <div>
                <p className="font-medium text-sm">
                  Liquidez {p.tokenASymbol}/{p.tokenBSymbol}
                </p>
                <p className="text-xs text-muted-foreground">
                  {fmt(p.currentA)} {p.tokenASymbol} + {fmt(p.currentB)} {p.tokenBSymbol}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-sm">{fmtMoney(currentUsd)}</p>
                <p className="text-xs text-accent">+{fmtMoney(earningsUsd)}</p>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};
