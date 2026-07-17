import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useWallet } from "@/contexts/WalletContext";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { usePortfolioCalculations } from "@/components/portfolio/hooks/usePortfolioCalculations";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";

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
  const { assets: onchainAssets } = useOnchainAssets();
  const { assets: localAssets } = useWallet();
  const { rate: brlRate } = useUsdBrlRate();
  const { summary } = usePositionsSnapshot();

  const extraPositionsUsd =
    (summary?.stakingCurrentUsd || 0) +
    (summary?.liquidityCurrentUsd || 0) +
    (summary?.farmingCurrentUsd || 0) +
    (summary?.rwaCurrentUsd || 0) +
    (summary?.lendingCurrentUsd || 0);
  const { portfolioValue, portfolioChange } = usePortfolioCalculations({
    onchainAssets: isConnected ? onchainAssets : undefined,
    useOnchainOnly: isConnected,
    extraPositionsUsd,
  });

  const name = profile?.display_name || profile?.username || "Investidor";
  const avatar = profile?.avatar_url || (profile?.preferences as any)?.emoji || "🐋";

  const valueBrl = portfolioValue * (brlRate || 0);
  const dayChangeBrl = (valueBrl * (portfolioChange || 0)) / 100;
  const isPositive = (portfolioChange || 0) >= 0;

  return (
    <div className="text-center mb-4 mt-2">
      <div className="text-sm text-muted-foreground">
        {greetingByHour()}, {name} <span aria-hidden>{avatar}</span>
      </div>
      <div className="text-3xl font-bold text-primary mt-1">
        {formatBRL(valueBrl)}
      </div>
      <div className={`text-xs mt-1 ${isPositive ? "text-green-500" : "text-red-500"}`}>
        {isPositive ? "+" : ""}{formatBRL(dayChangeBrl)} hoje ({isPositive ? "+" : ""}{(portfolioChange || 0).toFixed(2)}%)
      </div>
    </div>
  );
};
