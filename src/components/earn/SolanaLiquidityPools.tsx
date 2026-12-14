import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Wallet, RefreshCw, Droplets, ArrowDownUp, AlertTriangle } from 'lucide-react';
import { useMeteoraLiquidity } from '@/hooks/useMeteoraLiquidity';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { LiquidityPoolInfo, LiquidityPoolKey, LIQUIDITY_SOL_BUFFER } from '@/services/solana/meteoraLiquidity';
import { LiquidityZapInDialog } from './LiquidityZapInDialog';
import { LiquidityWithdrawDialog } from './LiquidityWithdrawDialog';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { useSolUsdPrice } from '@/hooks/positions/useSolUsdPrice';
import { OutOfRangeNotice } from '@/components/liquidity/OutOfRangeNotice';
import { useLanguage } from '@/contexts/LanguageContext';
import { fillMessage, intlLocale } from '@/lib/i18n/messages';

export const SolanaLiquidityPools = () => {
  const { t, locale } = useLanguage();
  const dateLocale = intlLocale(locale);
  const { isConnected, solBalance } = useUnifiedWallet();
  const {
    pools, isLoading, isWithdrawing,
    onChainPositions, withdraw, getPoolDeposit, refreshData, clearRecentlyWithdrawn,
  } = useMeteoraLiquidity();

  const [showZapDialog, setShowZapDialog] = useState(false);
  const [selectedPool, setSelectedPool] = useState<LiquidityPoolInfo | null>(null);
  const [withdrawPool, setWithdrawPool] = useState<LiquidityPoolInfo | null>(null);
  const [recenteringKey, setRecenteringKey] = useState<LiquidityPoolKey | null>(null);
  const [recenterMode, setRecenterMode] = useState(false);

  // Recentralizar: resgata a posição atual e reabre o depósito já sugerindo
  // faixa larga. O usuário paga apenas a taxa de rede das transações.
  const handleRecenter = async (pool: LiquidityPoolInfo) => {
    setRecenteringKey(pool.key as LiquidityPoolKey);
    try {
      const ok = await withdraw(pool.key as LiquidityPoolKey);
      if (!ok) return;
      setSelectedPool(pool);
      setRecenterMode(true);
      setShowZapDialog(true);
    } finally {
      setRecenteringKey(null);
    }
  };

  // Depois de depositar de novo (inclusive ao recentralizar), a supressão
  // pós-resgate precisa sair do caminho para a posição nova aparecer.
  const handleZapSuccess = () => {
    if (selectedPool) clearRecentlyWithdrawn(selectedPool.key);
    refreshData();
  };

  // Se o usuário desistir do depósito após recentralizar, força uma releitura
  // da blockchain para o card refletir o resgate imediatamente.
  const handleZapClose = () => {
    setShowZapDialog(false);
    if (recenterMode) {
      setRecenterMode(false);
      void refreshData();
    }
  };
  const { rate: brlRate } = useUsdBrlRate();
  const solPrice = useSolUsdPrice();

  const solInsufficientForFees = solBalance < LIQUIDITY_SOL_BUFFER;

  if (!isConnected) {
    return (
      <Card className="p-8 text-center">
        <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h2 className="text-2xl font-bold mb-4">{t("earn.connectWalletTitle")}</h2>
        <p className="text-muted-foreground">
          {t("earn.liquidityWalletGate")}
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
      {/* Explanatory text */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <ArrowDownUp className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t("earn.liquidityIntro")}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Pool cards */}
      {pools.map(pool => {
        const userDeposit = getPoolDeposit(pool.key);
        const onChainPosition = onChainPositions[pool.key];
        const hasOnchainBalance = !!onChainPosition && (
          onChainPosition.totalTokenA > 0 ||
          onChainPosition.totalTokenB > 0 ||
          (onChainPosition.feeA ?? 0) > 0 ||
          (onChainPosition.feeB ?? 0) > 0
        );
        const hasPosition = !!userDeposit || hasOnchainBalance;

        // {t("common.earningsAccrued")} = APENAS taxas reais retornadas pelo SDK Meteora (feeA/feeB).
        // NÃO usar (totalAtual - depositado) porque essa diferença reflete também variação
        // de preço (impermanent loss/gain), não rendimento.
        const earningsA = onChainPosition?.feeA ?? 0;
        const earningsB = onChainPosition?.feeB ?? 0;

        return (
          <Card key={pool.key}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Droplets className="w-5 h-5 text-primary" />
                  {pool.tokenA.displayName}/{pool.tokenB.displayName}
                </CardTitle>
                <div className="flex items-center gap-1">
                  <Badge variant="secondary" className="text-xs">
                    {pool.estimatedApy > 0 && pool.estimatedApy <= 300
                      ? fillMessage(t("farm.perYearApy"), pool.estimatedApy.toFixed(1))
                      : t("earn.variableYield")}
                  </Badge>
                </div>

              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {solInsufficientForFees && (
                <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-warning mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-foreground">
                    <span className="font-semibold">{t("earn.solInsufficientTitle")}</span>{' '}
                    <span className="text-muted-foreground">
                      {fillMessage(
                        t("earn.solInsufficientBody"),
                        LIQUIDITY_SOL_BUFFER.toFixed(2),
                        solBalance.toFixed(4),
                      )}
                    </span>
                  </p>
                </div>
              )}
              {hasPosition && onChainPosition?.outOfRange && (
                <OutOfRangeNotice
                  pair={pool.key}
                  onRecenter={() => handleRecenter(pool)}
                  isRecentering={recenteringKey === pool.key || isWithdrawing}
                />
              )}

              {/* Active position info */}
              {hasPosition && (
                <div className="rounded-lg bg-muted/50 p-3 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs text-muted-foreground">{t("earn.deposited")}</p>
                      <p className="text-sm font-semibold">
                        {(userDeposit?.totalA ?? onChainPosition?.totalTokenA ?? 0).toFixed(4)} {pool.tokenA.displayName} + {(userDeposit?.totalB ?? onChainPosition?.totalTokenB ?? 0).toFixed(2)} {pool.tokenB.displayName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">{t("common.earningsAccrued")}</p>
                      <p className="text-sm font-semibold text-success">
                        {onChainPosition
                          ? `+${earningsA.toFixed(4)} ${pool.tokenA.displayName} / +${earningsB.toFixed(2)} ${pool.tokenB.displayName}`
                          : t("common.loading")}
                      </p>
                    </div>
                  </div>
                  {onChainPosition && (
                    <div>
                      <p className="text-xs text-muted-foreground">{t("earn.currentBalance")}</p>
                      <p className="text-sm">
                        {onChainPosition.totalTokenA.toFixed(4)} {pool.tokenA.displayName} + {onChainPosition.totalTokenB.toFixed(2)} {pool.tokenB.displayName}
                      </p>
                    </div>
                  )}
                  {userDeposit && (
                    <p className="text-xs text-muted-foreground">
                      {t("earn.investedOn")}: {new Date(userDeposit.createdAt).toLocaleDateString(dateLocale)}
                    </p>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  disabled={solInsufficientForFees}
                  onClick={() => {
                    setSelectedPool(pool);
                    setRecenterMode(false);
                    setShowZapDialog(true);
                  }}
                >
                  {t("common.deposit")}
                </Button>
                {hasPosition && (
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setWithdrawPool(pool)}
                    disabled={isWithdrawing}
                  >
                    {isWithdrawing ? (
                      <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />{t("earn.redeeming")}</>
                    ) : (
                      t("common.redeem")
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Disclaimer */}
      <p className="text-xs text-muted-foreground text-center">
        {t("earn.yieldsDisclaimer")}
      </p>

      {/* Zap-In Dialog */}
      <LiquidityZapInDialog
        open={showZapDialog}
        onClose={handleZapClose}
        initialRangeWidth={recenterMode ? 'larga' : undefined}
        pool={selectedPool}
        onSuccess={handleZapSuccess}
      />

      {/* Withdraw Dialog */}
      <LiquidityWithdrawDialog
        open={!!withdrawPool}
        onClose={() => setWithdrawPool(null)}
        position={withdrawPool ? (() => {
          const dep = getPoolDeposit(withdrawPool.key);
          const onchain = onChainPositions[withdrawPool.key];
          const currentA = onchain?.totalTokenA ?? dep?.totalA ?? 0;
          const currentB = onchain?.totalTokenB ?? dep?.totalB ?? 0;
          return {
            poolKey: withdrawPool.key,
            tokenASymbol: withdrawPool.tokenA.displayName,
            tokenBSymbol: withdrawPool.tokenB.displayName,
            currentA,
            currentB,
            // Rendimento real = taxas acumuladas na pool (mesma conta do card
            // de Posições). Diferença de saldo vem do rebalanceamento da faixa.
            earningsA: Math.max(0, onchain?.feeA ?? 0),
            earningsB: Math.max(0, onchain?.feeB ?? 0),
            depositedA: dep?.totalA ?? 0,
            depositedB: dep?.totalB ?? 0,
          };
        })() : null}

        onConfirm={async (key) => {
          const ok = await withdraw(key as LiquidityPoolKey);
          if (ok) refreshData();
          return ok;
        }}
        solPrice={solPrice}
        brlRate={brlRate}
      />
    </div>
  );
};
