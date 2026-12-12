import React from "react";
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import { TrendingUp, ShoppingCart, PiggyBank, HandCoins } from "lucide-react";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { useLanguage } from "@/contexts/LanguageContext";
import { intlLocale } from "@/lib/i18n/messages";

type ActionCard = {
  id: string;
  title: string;
  value: string;
  path: string;
  icon: React.ElementType;
};

/** Berry-like action tiles: compact, direct navigate, no expand morph / no blue hover. */
export const HomeActionGrid: React.FC = () => {
  const navigate = useNavigate();
  const { locale, t } = useLanguage();
  const numberLocale = intlLocale(locale);
  const { summary, brlRate, isReady, stakingPositions, liquidityPositions, rwaPositions, lendingPositions } =
    usePositionsSnapshot();

  const formatBRL = (usd: number, rate: number | null) =>
    (usd * (rate || 0)).toLocaleString(numberLocale, {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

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

  const cards: ActionCard[] = [
    {
      id: "posicoes",
      title: t("home.activePositions"),
      value: isReady && brlRate ? formatBRL(total, brlRate) : `${count}`,
      path: "/earn",
      icon: TrendingUp,
    },
    {
      id: "comprar",
      title: t("home.buyTokens"),
      value: t("home.buyTokensDesc"),
      path: "/comprar-tokens",
      icon: ShoppingCart,
    },
    {
      id: "investir",
      title: t("home.invest"),
      value: t("home.yields"),
      path: "/earn?tab=staking",
      icon: PiggyBank,
    },
    {
      id: "emprestar",
      title: t("home.lend"),
      value: t("home.lendValue"),
      path: "/lending",
      icon: HandCoins,
    },
  ];

  return (
    <div className="grid w-full grid-cols-2 gap-2.5">
      {cards.map((card) => (
        <motion.button
          key={card.id}
          type="button"
          whileTap={{ scale: 0.97 }}
          transition={{ type: "spring", stiffness: 420, damping: 28 }}
          onClick={() => navigate(card.path)}
          className="home-action-card flex min-h-[96px] w-full min-w-0 flex-col items-start justify-between gap-2 rounded-2xl border border-border/80 bg-card p-3 text-left shadow-none transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-0 active:bg-muted/50 lg:min-h-[88px] lg:p-2.5"
        >
          <card.icon className="h-5 w-5 shrink-0 text-foreground/80" strokeWidth={2} />
          <div className="w-full min-w-0">
            <h4 className="text-sm font-semibold leading-snug text-foreground break-words whitespace-normal">
              {card.title}
            </h4>
            {card.value ? (
              <p className="home-action-value mt-0.5 text-xs leading-snug text-muted-foreground break-words whitespace-normal">
                {card.value}
              </p>
            ) : null}
          </div>
        </motion.button>
      ))}
    </div>
  );
};
