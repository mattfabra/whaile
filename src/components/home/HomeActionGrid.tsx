import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import { TrendingUp, ShoppingCart, PiggyBank, HandCoins, ArrowRight } from "lucide-react";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { intlLocale } from "@/lib/i18n/messages";

const MotionButton = motion.create(Button);

type ActionCard = {
  id: string;
  title: string;
  value: string;
  description: string;
  path: string;
  icon: React.ElementType;
  detail?: React.ReactNode;
};

export const HomeActionGrid: React.FC = () => {
  const navigate = useNavigate();
  const { locale, t } = useLanguage();
  const numberLocale = intlLocale(locale);
  const [activeId, setActiveId] = useState<string | null>(null);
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
      value: isReady && brlRate ? formatBRL(total, brlRate) : "—",
      description: `${count} ${count === 1 ? t("home.activePositionOne") : t("home.activePositionMany")}`,
      path: "/earn",
      icon: TrendingUp,
      detail: (
        <dl className="text-sm divide-y divide-border/60">
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">{t("home.staking")}</dt>
            <dd className="font-medium">{formatBRL(summary?.stakingCurrentUsd || 0, brlRate)}</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">{t("home.liquidity")}</dt>
            <dd className="font-medium">{formatBRL(summary?.liquidityMarketUsd || 0, brlRate)}</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">{t("home.rwa")}</dt>
            <dd className="font-medium">{formatBRL(summary?.rwaCurrentUsd || 0, brlRate)}</dd>
          </div>
        </dl>
      ),
    },
    {
      id: "comprar",
      title: t("home.buyTokens"),
      value: t("home.cryptoStocks"),
      description: t("home.buyTokensDesc"),
      path: "/comprar-tokens",
      icon: ShoppingCart,
    },
    {
      id: "investir",
      title: t("home.invest"),
      value: t("home.yields"),
      description: t("home.investDesc"),
      path: "/earn?tab=staking",
      icon: PiggyBank,
    },
    {
      id: "emprestar",
      title: t("home.lend"),
      value: t("home.lendValue"),
      description: t("home.lendDesc"),
      path: "/lending",
      icon: HandCoins,
    },
  ];

  const activeCard = cards.find((c) => c.id === activeId);
  const secondary = cards.filter((c) => c.id !== activeId);

  return (
    <div className="w-full" onClick={(e) => e.target === e.currentTarget && setActiveId(null)}>
      <motion.div layout className="flex flex-col gap-3">
        <AnimatePresence mode="popLayout">
          {activeCard && (
            <motion.div
              key={activeCard.id}
              layoutId={activeCard.id}
              onClick={() => navigate(activeCard.path)}
              transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
              className="cursor-pointer rounded-xl border border-primary/30 bg-card p-4 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <activeCard.icon className="h-6 w-6 lg:h-5 lg:w-5 text-primary" />
                <span className="flex items-center gap-1 text-xs text-primary">
                  {t("common.open")} <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-3">
                <h3 className="text-base font-medium text-foreground">{activeCard.title}</h3>
                <p className="text-xl font-semibold text-foreground">{activeCard.value}</p>
              </div>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="mt-3"
              >
                {activeCard.detail ?? (
                  <p className="text-sm text-muted-foreground">{activeCard.description}</p>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div layout className={`grid gap-3 ${activeId ? "grid-cols-3" : "grid-cols-2"}`}>
          {(activeId ? secondary : cards).map((card) => (
            <MotionButton
              key={card.id}
              layoutId={card.id}
              type="button"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                setActiveId(card.id);
              }}
              transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
              className={`home-action-card w-full min-w-0 items-start flex flex-col justify-between gap-3 whitespace-normal rounded-xl border border-border bg-card p-3.5 text-left shadow-sm transition-transform duration-150 active:scale-[0.98] hover:border-primary/40 hover:bg-card lg:p-3 ${
                activeId ? "h-auto !min-h-[120px] lg:h-20 lg:!min-h-0" : "h-auto !min-h-[120px] lg:h-28 lg:!min-h-0"
              }`}
            >
              <card.icon
                className="shrink-0 text-primary !h-6 !w-6 lg:!h-5 lg:!w-5"
              />

              <div className="w-full min-w-0">
                <h4
                  className={`font-semibold leading-snug text-foreground lg:truncate lg:font-medium ${
                    activeId ? "text-xs lg:text-[11px]" : "text-sm"
                  }`}
                >
                  {card.title}
                </h4>
                <p
                  className={`home-action-value mt-1 leading-snug text-muted-foreground lg:mt-0 lg:truncate ${
                    activeId ? "text-xs lg:text-[10px]" : "text-sm lg:text-xs"
                  }`}
                >
                  {card.value}
                </p>
              </div>
            </MotionButton>
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
};
