import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";

const formatBRL = (usd: number, rate: number | null) => {
  const brl = usd * (rate || 0);
  return brl.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export const HomeActivePositionsCard: React.FC = () => {
  const navigate = useNavigate();
  const { summary, brlRate, isReady, stakingPositions, liquidityPositions, rwaPositions, lendingPositions } =
    usePositionsSnapshot();

  const total =
    (summary?.stakingCurrentUsd || 0) +
    (summary?.liquidityMarketUsd || 0) +
    (summary?.rwaCurrentUsd || 0) +
    (summary?.lendingCurrentUsd || 0);


  const count =
    (stakingPositions?.length || 0) +
    (liquidityPositions?.length || 0) +
    (rwaPositions?.length || 0) +
    (lendingPositions?.length || 0);

  return (
    <Card
      onClick={() => navigate("/earn")}
      className="cursor-pointer hover:border-primary/40 transition-colors h-full"
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          Posições Ativas
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {!brlRate || !isReady ? (
          <div className="space-y-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-32" />
            <div className="grid grid-cols-2 gap-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        ) : (
          <>
            <div>
              <div className="text-xs text-muted-foreground">Total investido</div>
              <div className="text-xl font-semibold text-foreground">
                {formatBRL(total, brlRate)}
              </div>
            </div>

            <dl className="text-xs divide-y divide-border/60">
              <div className="flex items-center justify-between py-1.5">
                <dt className="text-muted-foreground">Staking</dt>
                <dd className="font-medium">
                  {formatBRL(summary?.stakingCurrentUsd || 0, brlRate)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <dt className="text-muted-foreground">Liquidez</dt>
                <dd className="font-medium">
                  {formatBRL(summary?.liquidityMarketUsd || 0, brlRate)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <dt className="text-muted-foreground">Renda Real</dt>
                <dd className="font-medium">
                  {formatBRL(summary?.rwaCurrentUsd || 0, brlRate)}
                </dd>
              </div>
            </dl>

            <div className="text-[11px] text-muted-foreground pt-1">
              {count} {count === 1 ? "posição ativa" : "posições ativas"}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
