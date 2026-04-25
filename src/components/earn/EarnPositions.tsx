import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Wallet, TrendingUp, Coins, Sprout, Droplets, Landmark, RefreshCw } from "lucide-react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useEarnPositions } from "@/hooks/useEarnPositions";
import { StakingPositionCard } from "./StakingPositionCard";
import { FarmingPositionCard } from "./FarmingPositionCard";
import { RwaPositionCard, ProtectedPositionCard } from "./RwaPositionCard";
import { LiquidityWithdrawDialog } from "./LiquidityWithdrawDialog";
import { useEffect, useState } from "react";
import type { LiquidityPositionItem } from "@/hooks/useEarnPositions";

interface EarnPositionsProps {
  onNavigateTab: (tab: string) => void;
}

const fmtUsd = (n: number) =>
  `$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtBrl = (n: number) =>
  `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtToken = (n: number, decimals = 4) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: decimals });

const convertMoney = (usd: number, brlRate: number | null) => (brlRate ? fmtBrl(usd * brlRate) : fmtUsd(usd));

const PositionEmptyState = ({ onNavigateTab }: { onNavigateTab: (tab: string) => void }) => (
  <Card className="p-8 text-center space-y-4">
    <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground" />
    <h2 className="text-xl font-bold">Você ainda não tem posições ativas</h2>
    <p className="text-sm text-muted-foreground">
      Explore as opções e comece a fazer seu dinheiro trabalhar por você.
    </p>
    <Button onClick={() => onNavigateTab("staking")} size="lg">Explorar investimentos</Button>
  </Card>
);

const PositionLoading = () => (
  <div className="space-y-4">
    <Skeleton className="h-28 w-full" />
    <Skeleton className="h-40 w-full" />
    <Skeleton className="h-40 w-full" />
  </div>
);

export const EarnPositions = ({ onNavigateTab }: EarnPositionsProps) => {
  const { login } = useUnifiedWallet();
  const {
    isAuthenticated,
    brlRate,
    solPrice,
    isLoading,
    summary,
    stakingPositions,
    farmingPositions,
    liquidityPositions,
    rwaPositions,
    protectedPosition,
    refreshAll,
    stakingActions,
    farmingActions,
    liquidityActions,
  } = useEarnPositions();

  const [withdrawTarget, setWithdrawTarget] = useState<LiquidityPositionItem | null>(null);

  // Hard cap on the loading skeleton so we never show an eternal spinner if
  // on-chain discovery is slow. After 2.5s, fall through to the empty state;
  // when discovery eventually returns positions, they render automatically.
  const [skeletonExpired, setSkeletonExpired] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSkeletonExpired(true), 2500);
    return () => clearTimeout(t);
  }, []);

  const hasPositions =
    stakingPositions.length > 0 ||
    farmingPositions.length > 0 ||
    liquidityPositions.length > 0 ||
    rwaPositions.length > 0 ||
    !!protectedPosition;

  if (!isAuthenticated) {
    return (
      <Card className="p-8 text-center space-y-4">
        <Wallet className="h-12 w-12 mx-auto text-muted-foreground" />
        <h2 className="text-xl font-bold">Conecte sua carteira Whaile para ver suas posições</h2>
        <Button onClick={login} size="lg">Conectar carteira</Button>
      </Card>
    );
  }

  if (!hasPositions) {
    if (isLoading && !skeletonExpired) return <PositionLoading />;
    return <PositionEmptyState onNavigateTab={onNavigateTab} />;
  }

  return (
    <div className="space-y-6">
      <Card className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Resumo Geral</h3>
            </div>
            <p className="text-sm text-muted-foreground">On-chain para saldo atual, histórico para custo e rendimento.</p>
          </div>
          <Button variant="outline" size="sm" onClick={refreshAll}>
            <RefreshCw className="h-4 w-4 mr-2" /> Atualizar
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Total investido</p>
            <p className="text-2xl font-bold">{convertMoney(summary.totalInvestedUsd, brlRate)}</p>
          </Card>
        </div>
      </Card>

      {stakingPositions.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Coins className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Meu Rendimento</h3>
          </div>

          {stakingPositions.map((position) => (
            <StakingPositionCard
              key={position.id}
              type={position.type}
              depositedSol={position.depositedSol}
              currentSolEquivalent={position.currentSolEquivalent}
              tokenBalance={position.tokenBalance}
              depositDate={position.depositDate}
              solPrice={solPrice}
              brlRate={brlRate}
              apyPercent={position.apyPercent}
              isWithdrawing={stakingActions.isWithdrawing}
              onWithdraw={async (amount) => {
                await stakingActions.withdraw(position.type, amount, position.tokenBalance);
              }}
              onNavigateStaking={() => onNavigateTab("staking")}
            />
          ))}
        </section>
      )}

      {liquidityPositions.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Minha Liquidez</h3>
          </div>

          <Accordion type="single" collapsible className="rounded-lg border px-4">
            {liquidityPositions.map((position) => {
              const investedUsd = (position.tokenASymbol === "SOL" ? position.depositedA * solPrice : position.depositedA) + (position.tokenBSymbol === "SOL" ? position.depositedB * solPrice : position.depositedB);
              const currentUsd = (position.tokenASymbol === "SOL" ? position.currentA * solPrice : position.currentA) + (position.tokenBSymbol === "SOL" ? position.currentB * solPrice : position.currentB);
              const earningsUsd = Math.max(0, currentUsd - investedUsd);

              return (
                <AccordionItem value={position.id} key={position.id}>
                  <AccordionTrigger className="text-left hover:no-underline">
                    <div className="flex w-full items-center justify-between gap-3 pr-3">
                      <div>
                        <p className="font-medium">Par {position.poolKey}</p>
                        <p className="text-xs text-muted-foreground">
                          {fmtToken(position.currentA)} {position.tokenASymbol} + {fmtToken(position.currentB)} {position.tokenBSymbol}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{convertMoney(currentUsd, brlRate)}</p>
                        <p className="text-xs text-accent">+{convertMoney(earningsUsd, brlRate)}</p>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4 pt-2">
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground">Investido</p>
                        <p className="font-semibold">{fmtToken(position.depositedA)} {position.tokenASymbol} + {fmtToken(position.depositedB)} {position.tokenBSymbol}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Saldo atual</p>
                        <p className="font-semibold">{fmtToken(position.currentA)} {position.tokenASymbol} + {fmtToken(position.currentB)} {position.tokenBSymbol}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Rendimento acumulado</p>
                        <p className="font-semibold text-accent">+{fmtToken(position.earningsA)} {position.tokenASymbol} + {fmtToken(position.earningsB)} {position.tokenBSymbol}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">APY estimado</p>
                        <p className="font-semibold">~{fmtToken(position.estimatedApy, 1)}% a.a.</p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="destructive"
                        className="flex-1"
                        disabled={liquidityActions.isWithdrawing}
                        onClick={() => setWithdrawTarget(position)}
                      >
                        Resgatar tudo
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1" onClick={() => onNavigateTab("liquidity")}>Adicionar mais</Button>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </section>
      )}

      {farmingPositions.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sprout className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Meus Grupos de Investimento</h3>
          </div>

          {farmingPositions.map((position) => (
            <FarmingPositionCard
              key={position.id}
              poolKey={position.poolKey as any}
              tokenASymbol={position.tokenASymbol}
              tokenBSymbol={position.tokenBSymbol}
              depositedA={position.depositedA}
              depositedB={position.depositedB}
              earnings={position.earnings}
              depositDate={position.depositDate}
              lastCompoundAt={position.lastCompoundAt}
              autoCompound={position.autoCompound}
              solPrice={solPrice}
              brlRate={brlRate}
              estimatedApy={position.estimatedApy}
              isWithdrawing={farmingActions.isWithdrawing}
              onWithdraw={() => farmingActions.withdraw(position.poolKey as any)}
              onToggleAutoCompound={(enabled) => farmingActions.toggleAutoCompound(position.poolKey as any, enabled)}
              onNavigateFarming={() => onNavigateTab("farming")}
            />
          ))}
        </section>
      )}

      {(rwaPositions.length > 0 || protectedPosition) && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Minha Renda Real</h3>
          </div>

          {rwaPositions.map((position) => (
            <RwaPositionCard
              key={position.id}
              title={position.title}
              investedUsdc={position.investedUsdc}
              currentBalance={position.currentBalance}
              balanceLabel={position.balanceLabel}
              apyPercent={position.apyPercent}
              depositDate={position.depositDate}
              brlRate={brlRate}
              onInvestMore={() => onNavigateTab("realyield")}
              onWithdraw={() => onNavigateTab("realyield")}
            />
          ))}

          {protectedPosition && (
            <ProtectedPositionCard
              protectedInvested={protectedPosition.protectedInvested}
              protectedBalance={protectedPosition.protectedBalance}
              yieldInvested={protectedPosition.yieldInvested}
              yieldBalance={protectedPosition.yieldBalance}
              depositDate={protectedPosition.depositDate}
              brlRate={brlRate}
              onInvestMore={() => onNavigateTab("realyield")}
              onWithdraw={() => onNavigateTab("realyield")}
            />
          )}
        </section>
      )}

      <LiquidityWithdrawDialog
        open={!!withdrawTarget}
        onClose={() => setWithdrawTarget(null)}
        position={withdrawTarget ? {
          poolKey: withdrawTarget.poolKey,
          tokenASymbol: withdrawTarget.tokenASymbol,
          tokenBSymbol: withdrawTarget.tokenBSymbol,
          currentA: withdrawTarget.currentA,
          currentB: withdrawTarget.currentB,
          earningsA: withdrawTarget.earningsA,
          earningsB: withdrawTarget.earningsB,
        } : null}
        onConfirm={async (key) => {
          const ok = await liquidityActions.withdraw(key as any);
          if (ok) refreshAll();
          return ok;
        }}
        solPrice={solPrice}
        brlRate={brlRate}
      />
    </div>
  );
};