import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useWallet } from "@/contexts/WalletContext";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { usePortfolioCalculations } from "@/components/portfolio/hooks/usePortfolioCalculations";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { AnimateNumber } from "@/components/ui/animated-blur-number";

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
  const { assets: onchainAssets, pricesReady, balancesReady } = useOnchainAssets();
  const { assets: localAssets } = useWallet();
  const { rate: brlRate } = useUsdBrlRate();
  const { summary, isReady: positionsReady } = usePositionsSnapshot();

  const extraPositionsUsd =
    (summary?.stakingCurrentUsd || 0) +
    (summary?.liquidityCurrentUsd || 0) +
    (summary?.farmingCurrentUsd || 0) +
    (summary?.rwaCurrentUsd || 0) +
    (summary?.lendingCurrentUsd || 0);
  // Valor dessas mesmas posições 24h atrás: preços de ontem (SOL e ouro) sem o
  // rendimento do dia. Assim a variação mostra valorização + rendimento.
  const extraPositionsPrevUsd =
    summary?.prevTotalUsd ?? Math.max(0, extraPositionsUsd - (summary?.dailyYieldUsd || 0));
  const { portfolioValue, portfolioChange, isReady } = usePortfolioCalculations({
    onchainAssets: isConnected ? onchainAssets : undefined,
    useOnchainOnly: isConnected,
    extraPositionsUsd,
    extraPositionsPrevUsd,
    assetsReady: isConnected ? balancesReady : true,
    // Mostra o saldo líquido assim que estiver disponível; as posições são
    // incorporadas incrementalmente quando cada leitura terminar.
    extraPositionsReady: true,
  });

  const name = profile?.display_name || profile?.username || "Investidor";

  const showValue = isReady && !!brlRate;
  const valueBrl = portfolioValue * (brlRate || 0);
  const dayChangeBrl = (valueBrl * (portfolioChange || 0)) / 100;
  const isPositive = (portfolioChange || 0) >= 0;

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
          <div className={`text-sm font-bold mt-1 ${isPositive ? "text-success" : "text-destructive"}`}>
            {isPositive ? "+" : ""}{formatBRL(dayChangeBrl)} hoje ({isPositive ? "+" : ""}{(portfolioChange || 0).toFixed(2)}%)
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
