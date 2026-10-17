import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { usePortfolioCalculations } from "@/components/portfolio/hooks/usePortfolioCalculations";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { AnimateNumber } from "@/components/ui/animated-blur-number";
import { portfolioMarketChange } from "@/utils/portfolioMarketChange";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Info } from "lucide-react";

const greetingByHour = () => {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
};

const formatBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const HomeGreeting: React.FC = () => {
  const { profile } = useAuth();
  const { isConnected } = useUnifiedWallet();
  const { assets: onchainAssets, balancesReady } = useOnchainAssets();
  const { rate: brlRate } = useUsdBrlRate();
  const { summary, isReady: positionsReady } = usePositionsSnapshot();

  const extraPositionsUsd =
    (summary?.stakingCurrentUsd || 0) +
    (summary?.liquidityCurrentUsd || 0) +
    (summary?.farmingCurrentUsd || 0) +
    (summary?.rwaCurrentUsd || 0) +
    (summary?.lendingCurrentUsd || 0);
  const extraPositionsPrevUsd = summary.prevTotalUsd;
  const { portfolioValue, previousPortfolioValue, isChangeReady, isReady } = usePortfolioCalculations({
    onchainAssets: isConnected ? onchainAssets : undefined,
    useOnchainOnly: isConnected,
    extraPositionsUsd,
    extraPositionsPrevUsd,
    assetsReady: isConnected ? balancesReady : true,
    // Mostra o saldo líquido assim que estiver disponível; as posições são
    // incorporadas incrementalmente quando cada leitura terminar.
    extraPositionsReady: true,
    extraPositionsChangeReady: positionsReady && summary.marketChangeReady,
  });

  const name = profile?.display_name || profile?.username || "Investidor";

  const showValue = isReady && !!brlRate;
  const valueBrl = portfolioValue * (brlRate || 0);
  const marketChange = isChangeReady && brlRate
    ? portfolioMarketChange(portfolioValue, previousPortfolioValue, brlRate)
    : null;
  const isPositive = (marketChange?.amountBrl ?? 0) >= 0;

  return (
    <div className="text-center mb-6 mt-4 space-y-2 lg:mb-8 lg:mt-2 lg:text-left">
      <div className="text-sm font-medium text-muted-foreground">
        {greetingByHour()}, {name}
      </div>
      {showValue ? (
        <>
          <AnimateNumber
            value={valueBrl}
            locale="pt-BR"
            format={{ style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 }}
            className="text-4xl font-semibold text-foreground tracking-tight justify-center lg:justify-start lg:text-5xl"
          />
          <div className="flex flex-wrap items-center justify-center gap-1 lg:justify-start">
            {marketChange ? (
              <span className={`text-sm font-bold num ${isPositive ? "text-success" : "text-destructive"}`}>
                {isPositive ? "+" : ""}{formatBRL(marketChange.amountBrl)} ({isPositive ? "+" : ""}{marketChange.percent.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
              </span>
            ) : (
              <span className="text-sm text-muted-foreground">Variação indisponível</span>
            )}
            <span className="text-xs text-muted-foreground">Mercado · 24h estimado</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Sobre a variação de mercado">
                  <Info className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="max-w-72">
                Compara os ativos que você possui agora com os preços de 24h atrás, usando o dólar atual. Não é lucro realizado do dia: não inclui a oscilação do dólar, aportes, retiradas ou rendimento estimado por APY.
              </TooltipContent>
            </Tooltip>
          </div>
        </>
      ) : (
        <>
          <div className="mt-2 mx-auto h-11 w-48 rounded-lg bg-muted animate-pulse lg:mx-0" aria-label="Carregando saldo" />
          <div className="mt-3 mx-auto h-4 w-32 rounded-md bg-muted animate-pulse lg:mx-0" />
        </>
      )}
    </div>
  );
};
