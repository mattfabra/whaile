import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import { TrendingUp, ShoppingCart, PiggyBank, HandCoins, ArrowRight } from "lucide-react";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { Button } from "@/components/ui/button";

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

const formatBRL = (usd: number, rate: number | null) =>
  (usd * (rate || 0)).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const HomeActionGrid: React.FC = () => {
  const navigate = useNavigate();
  const [activeId, setActiveId] = useState<string | null>(null);
  const { summary, brlRate, isReady, stakingPositions, liquidityPositions, rwaPositions } =
    usePositionsSnapshot();

  const total =
    (summary?.stakingCurrentUsd || 0) +
    (summary?.liquidityMarketUsd || 0) +
    (summary?.rwaCurrentUsd || 0);

  const count =
    (stakingPositions?.length || 0) +
    (liquidityPositions?.length || 0) +
    (rwaPositions?.length || 0);

  const cards: ActionCard[] = [
    {
      id: "posicoes",
      title: "Posições ativas",
      value: isReady && brlRate ? formatBRL(total, brlRate) : "—",
      description: `${count} ${count === 1 ? "posição ativa" : "posições ativas"}`,
      path: "/earn",
      icon: TrendingUp,
      detail: (
        <dl className="text-sm divide-y divide-border/60">
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">Staking</dt>
            <dd className="font-medium">{formatBRL(summary?.stakingCurrentUsd || 0, brlRate)}</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">Liquidez</dt>
            <dd className="font-medium">{formatBRL(summary?.liquidityMarketUsd || 0, brlRate)}</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">Renda Real</dt>
            <dd className="font-medium">{formatBRL(summary?.rwaCurrentUsd || 0, brlRate)}</dd>
          </div>
        </dl>
      ),
    },
    {
      id: "comprar",
      title: "Comprar tokens",
      value: "Cripto e ações",
      description: "Criptomoedas ou ações de empresas, digitalmente",
      path: "/comprar-tokens",
      icon: ShoppingCart,
    },
    {
      id: "investir",
      title: "Investir",
      value: "Rendimentos",
      description: "Staking, Liquidez e Renda Real para render com seus ativos",
      path: "/earn?tab=staking",
      icon: PiggyBank,
    },
    {
      id: "emprestar",
      title: "Emprestar",
      value: "Juros em USDT",
      description: "Empreste seus ativos e receba juros",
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
                <activeCard.icon className="h-6 w-6 text-primary" />
                <span className="flex items-center gap-1 text-xs text-primary">
                  Abrir <ArrowRight className="h-3.5 w-3.5" />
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
              className={`w-full min-w-0 items-start flex flex-col justify-between gap-3 whitespace-normal rounded-xl border border-border bg-card p-3.5 text-left shadow-sm transition-colors hover:border-primary/40 hover:bg-card lg:p-3 ${
                activeId ? "h-auto !min-h-[112px] lg:h-20 lg:!min-h-0" : "h-auto !min-h-[144px] lg:h-28 lg:!min-h-0"
              }`}
            >
              <span className={`flex shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary lg:bg-transparent lg:p-0 ${activeId ? "p-2" : "p-2.5"}`}>
                <card.icon className={activeId ? "!h-6 !w-6 lg:!h-4 lg:!w-4" : "!h-7 !w-7 lg:!h-5 lg:!w-5"} />
              </span>
              <div className="w-full min-w-0">
                <h4
                  className={`font-semibold leading-snug text-foreground lg:truncate lg:font-medium ${
                    activeId ? "text-xs lg:text-[11px]" : "text-sm"
                  }`}
                >
                  {card.title}
                </h4>
                <p
                  className={`mt-1 leading-snug text-muted-foreground lg:mt-0 lg:truncate ${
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
