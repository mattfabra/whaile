import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Wallet, RefreshCw, Clock, Coins, AlertTriangle, Info } from 'lucide-react';
import { useMeteoraFarming } from '@/hooks/useMeteoraFarming';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { FARMING_SOL_BUFFER, FarmingPoolInfo, PoolKey } from '@/services/solana/meteoraFarming';
import { LIQUIDITY_SOL_BUFFER } from '@/services/solana/meteoraLiquidity';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { FarmingZapInDialog } from '@/components/earn/FarmingZapInDialog';
import { LiquidityWithdrawDialog } from '@/components/earn/LiquidityWithdrawDialog';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// Buffer total exibido ao usuário (o maior dos dois)
const COFRE_SOL_BUFFER = Math.max(FARMING_SOL_BUFFER, LIQUIDITY_SOL_BUFFER);

export const FarmingPools = () => {
  const { isConnected } = useUnifiedWallet();
  const {
    pools, isLoading, isWithdrawing, isClaiming, autoCompoundSettings,
    poolEarnings, solBalance, withdraw, claimOnly, toggleAutoCompound,
    getPoolDeposit, refreshData,
  } = useMeteoraFarming();

  const [zapPool, setZapPool] = useState<FarmingPoolInfo | null>(null);
  const [withdrawPool, setWithdrawPool] = useState<FarmingPoolInfo | null>(null);
  const { rate: brlRate } = useUsdBrlRate();
  const { prices } = useCryptoPrices();
  const solPrice = prices.find((p: any) => p.symbol === 'SOL')?.price ?? 180;

  const solInsufficientForFees = useMemo(
    () => (solBalance ?? 0) < COFRE_SOL_BUFFER,
    [solBalance],
  );

  if (!isConnected) {
    return (
      <Card className="p-8 text-center">
        <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h2 className="text-2xl font-bold mb-4">Conecte sua carteira Whaile para começar</h2>
        <p className="text-muted-foreground">
          Você precisa conectar uma carteira para usar os Cofres Automáticos.
        </p>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <Card key={i}>
            <CardHeader><Skeleton className="h-6 w-40" /><Skeleton className="h-4 w-60" /></CardHeader>
            <CardContent><Skeleton className="h-24 w-full" /></CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero card explicativo do Cofre */}
      <Card className="border-accent/30 bg-accent/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-accent mt-0.5 flex-shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                Como funciona o Cofre Automático?
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Você deposita um valor em reais, o sistema converte para o par certo e
                <span className="text-foreground font-medium"> reinveste seu rendimento sozinho </span>
                toda vez que você abre o app. É juros sobre juros sem você precisar fazer nada.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Aviso de SOL insuficiente */}
      {solInsufficientForFees && (
        <Card className="border-warning/40 bg-warning/10">
          <CardContent className="pt-6 flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-warning mt-0.5 flex-shrink-0" />
            <p className="text-xs text-foreground">
              <span className="font-semibold">SOL insuficiente para criar um cofre.</span>{' '}
              <span className="text-muted-foreground">
                Você precisa de pelo menos {COFRE_SOL_BUFFER.toFixed(2)} SOL livre na carteira para taxas de rede. Saldo atual: {(solBalance ?? 0).toFixed(4)} SOL.
              </span>
            </p>
          </CardContent>
        </Card>
      )}

      {/* Pool cards */}
      {pools.map(pool => {
        const userDeposit = getPoolDeposit(pool.key);
        const earnings = poolEarnings[pool.key];
        const autoCompound = autoCompoundSettings[pool.key] ?? true; // default ON para cofres
        const hasPosition = !!userDeposit;
        const hasEarnings = earnings && (earnings.tokenA > 0 || earnings.tokenB > 0);

        return (
          <Card key={pool.key}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Coins className="w-5 h-5 text-primary" />
                  Cofre {pool.tokenA.symbol}/{pool.tokenB.symbol}
                </CardTitle>
                <div className="flex items-center gap-1">
                  <Badge variant="secondary" className="text-xs">
                    {pool.estimatedApy > 0 && pool.estimatedApy <= 300
                      ? `~${pool.estimatedApy.toFixed(1)}% ao ano`
                      : 'Rendimento variável'}
                  </Badge>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-[220px] text-xs">
                        O rendimento varia conforme o volume de trocas. O Cofre reinveste tudo automaticamente.
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>
              <CardDescription className="flex items-center gap-1.5 text-xs">
                <Sparkles className="h-3 w-3 text-accent" />
                <span className="text-accent font-medium">Reinvestimento automático</span>
                <span className="text-muted-foreground">— juros sobre juros</span>
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {hasPosition && userDeposit && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="text-xs text-muted-foreground">Saldo depositado</p>
                    <p className="text-sm font-semibold">
                      {userDeposit.totalA.toFixed(4)} {pool.tokenA.symbol}
                    </p>
                    <p className="text-sm font-semibold">
                      + {userDeposit.totalB.toFixed(2)} {pool.tokenB.symbol}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Rendimento acumulado</p>
                    <p className="text-sm font-semibold text-accent">
                      {earnings
                        ? `+${earnings.tokenA.toFixed(4)} ${pool.tokenA.symbol}`
                        : 'Carregando...'}
                    </p>
                    <p className="text-sm font-semibold text-accent">
                      {earnings
                        ? `+${earnings.tokenB.toFixed(2)} ${pool.tokenB.symbol}`
                        : ''}
                    </p>
                  </div>
                </div>
              )}

              {hasPosition && (
                <div className="flex items-center justify-between text-xs text-muted-foreground gap-2 px-1">
                  <button
                    type="button"
                    onClick={() => toggleAutoCompound(pool.key as PoolKey, !autoCompound)}
                    className="flex items-center gap-1.5 hover:text-foreground transition-colors"
                  >
                    <Sparkles className={`h-3 w-3 ${autoCompound ? 'text-accent' : 'text-muted-foreground'}`} />
                    <span>
                      Reinvestimento automático: <span className={autoCompound ? 'text-accent font-medium' : ''}>{autoCompound ? 'ON' : 'OFF'}</span>
                    </span>
                  </button>
                  {userDeposit?.lastCompoundAt && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>
                        Último: {formatDistanceToNow(new Date(userDeposit.lastCompoundAt), { addSuffix: true, locale: ptBR })}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Ações */}
              <div className="flex flex-wrap gap-2">
                <Button
                  className="flex-1 min-w-[120px]"
                  disabled={solInsufficientForFees}
                  onClick={() => setZapPool(pool)}
                >
                  Depositar
                </Button>
                {hasPosition && (
                  <>
                    <Button
                      variant="secondary"
                      className="flex-1 min-w-[120px]"
                      onClick={() => claimOnly(pool.key as PoolKey)}
                      disabled={isClaiming || !hasEarnings}
                      title={!hasEarnings ? 'Sem rendimento disponível ainda' : 'Sacar apenas o rendimento sem desfazer a posição'}
                    >
                      {isClaiming ? (
                        <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />Sacando...</>
                      ) : (
                        'Sacar rendimento'
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1 min-w-[120px]"
                      onClick={() => setWithdrawPool(pool)}
                      disabled={isWithdrawing}
                    >
                      {isWithdrawing ? (
                        <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />Resgatando...</>
                      ) : (
                        'Resgatar tudo'
                      )}
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}

      <p className="text-xs text-muted-foreground text-center">
        Os Cofres usam pools Meteora DLMM. Rendimento variável conforme volume de trocas.
      </p>

      {/* Zap-In Dialog (Cofre) */}
      <FarmingZapInDialog
        open={!!zapPool}
        onClose={() => setZapPool(null)}
        pool={zapPool}
        onSuccess={() => {
          refreshData();
        }}
      />

      {/* Withdraw Dialog reaproveitado */}
      <LiquidityWithdrawDialog
        open={!!withdrawPool}
        onClose={() => setWithdrawPool(null)}
        position={withdrawPool ? (() => {
          const dep = getPoolDeposit(withdrawPool.key);
          const earn = poolEarnings[withdrawPool.key];
          const currentA = (dep?.totalA ?? 0) + (earn?.tokenA ?? 0);
          const currentB = (dep?.totalB ?? 0) + (earn?.tokenB ?? 0);
          return {
            poolKey: withdrawPool.key,
            tokenASymbol: withdrawPool.tokenA.symbol,
            tokenBSymbol: withdrawPool.tokenB.symbol,
            currentA,
            currentB,
            earningsA: earn?.tokenA ?? 0,
            earningsB: earn?.tokenB ?? 0,
          };
        })() : null}
        onConfirm={async (key) => {
          const ok = await withdraw(key as PoolKey);
          if (ok) refreshData();
          return ok;
        }}
        solPrice={solPrice}
        brlRate={brlRate}
      />
    </div>
  );
};
