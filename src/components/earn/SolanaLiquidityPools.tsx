import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { TrendingUp, Wallet, RefreshCw, Droplets, ArrowDownUp, Info } from 'lucide-react';
import { useMeteoraLiquidity } from '@/hooks/useMeteoraLiquidity';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { LiquidityPoolKey, LIQUIDITY_SOL_BUFFER } from '@/services/solana/meteoraLiquidity';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const SolanaLiquidityPools = () => {
  const { isConnected, solBalance, tokens } = useUnifiedWallet();
  const {
    pools,
    isLoading,
    isDepositing,
    isWithdrawing,
    onChainPositions,
    deposit,
    withdraw,
    getPoolDeposit,
  } = useMeteoraLiquidity();

  const [showDepositDialog, setShowDepositDialog] = useState(false);
  const [selectedPool, setSelectedPool] = useState<LiquidityPoolKey | null>(null);
  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const [usdBrl, setUsdBrl] = useState<number>(5.0);

  // Fetch USD/BRL rate
  useEffect(() => {
    fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL')
      .then(r => r.json())
      .then(data => {
        const rate = parseFloat(data?.USDBRL?.bid);
        if (rate > 0) setUsdBrl(rate);
      })
      .catch(() => {});
  }, []);

  if (!isConnected) {
    return (
      <Card className="p-8 text-center">
        <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h2 className="text-2xl font-bold mb-4">Conecte sua carteira Whaile para começar</h2>
        <p className="text-muted-foreground">
          Você precisa conectar uma carteira para fornecer liquidez.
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

  const handleDeposit = async () => {
    if (!selectedPool || !amountA || !amountB) return;
    const success = await deposit(selectedPool, parseFloat(amountA), parseFloat(amountB));
    if (success) {
      setShowDepositDialog(false);
      setAmountA('');
      setAmountB('');
      setSelectedPool(null);
    }
  };

  const selectedPoolInfo = selectedPool ? pools.find(p => p.key === selectedPool) : null;

  // Available balance for deposit (SOL needs fee buffer reservation)
  const getMaxFor = (symbol: string, mint: string): number => {
    if (symbol === 'SOL') return Math.max(0, solBalance - LIQUIDITY_SOL_BUFFER);
    return tokens.find(t => t.mint === mint)?.amount ?? 0;
  };
  const getRawBalanceFor = (symbol: string, mint: string): number => {
    if (symbol === 'SOL') return solBalance;
    return tokens.find(t => t.mint === mint)?.amount ?? 0;
  };

  const maxA = selectedPoolInfo ? getMaxFor(selectedPoolInfo.tokenA.symbol, selectedPoolInfo.tokenA.mint) : 0;
  const maxB = selectedPoolInfo ? getMaxFor(selectedPoolInfo.tokenB.symbol, selectedPoolInfo.tokenB.mint) : 0;
  const balA = selectedPoolInfo ? getRawBalanceFor(selectedPoolInfo.tokenA.symbol, selectedPoolInfo.tokenA.mint) : 0;
  const balB = selectedPoolInfo ? getRawBalanceFor(selectedPoolInfo.tokenB.symbol, selectedPoolInfo.tokenB.mint) : 0;

  const numA = parseFloat(amountA) || 0;
  const numB = parseFloat(amountB) || 0;
  const exceedsA = numA > maxA + 1e-9;
  const exceedsB = numB > maxB + 1e-9;

  // Minimum deposit thresholds (cover rent + meaningful position)
  const getMinFor = (symbol: string): number => {
    if (symbol === 'SOL') return 0.01;
    if (symbol === 'WBTC') return 0.0001;
    if (symbol === 'WETH') return 0.005;
    return 0.5; // USDC, USDT and other stables
  };
  const minA = selectedPoolInfo ? getMinFor(selectedPoolInfo.tokenA.symbol) : 0;
  const minB = selectedPoolInfo ? getMinFor(selectedPoolInfo.tokenB.symbol) : 0;
  const belowMinA = numA > 0 && numA < minA;
  const belowMinB = numB > 0 && numB < minB;

  return (
    <div className="space-y-6">
      {/* Explanatory text */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <ArrowDownUp className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
            <p className="text-sm text-muted-foreground leading-relaxed">
              Forneça liquidez para que outros usuários possam fazer trocas. Você ganha uma parte de cada troca realizada com seu dinheiro.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Pool cards */}
      {pools.map(pool => {
        const userDeposit = getPoolDeposit(pool.key);
        const onChainPosition = onChainPositions[pool.key];

        // Calculate earnings
        const earningsA = onChainPosition && userDeposit
          ? Math.max(0, onChainPosition.totalTokenA - userDeposit.totalA)
          : 0;
        const earningsB = onChainPosition && userDeposit
          ? Math.max(0, onChainPosition.totalTokenB - userDeposit.totalB)
          : 0;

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
                    {pool.estimatedApy > 0 ? `~${pool.estimatedApy.toFixed(1)}% estimado ao ano` : 'Rendimento variável'}
                  </Badge>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-[220px] text-xs">
                        O rendimento varia conforme o volume de trocas realizadas neste par. Quanto mais trocas, maior o seu ganho.
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>
              {pool.feeRate && (
                <p className="text-xs text-muted-foreground">
                  Ganho por troca: {(pool.feeRate * 100).toFixed(2)}%
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Active position info */}
              {userDeposit && (
                <div className="rounded-lg bg-muted/50 p-3 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs text-muted-foreground">Depositado</p>
                      <p className="text-sm font-semibold">
                        {userDeposit.totalA.toFixed(4)} {pool.tokenA.displayName} + {userDeposit.totalB.toFixed(2)} {pool.tokenB.displayName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Rendimento acumulado</p>
                      <p className="text-sm font-semibold text-accent">
                        {onChainPosition
                          ? `+${earningsA.toFixed(4)} ${pool.tokenA.displayName} / +${earningsB.toFixed(2)} ${pool.tokenB.displayName}`
                          : 'Carregando...'}
                      </p>
                    </div>
                  </div>
                  {onChainPosition && (
                    <div>
                      <p className="text-xs text-muted-foreground">Saldo atual na posição</p>
                      <p className="text-sm">
                        {onChainPosition.totalTokenA.toFixed(4)} {pool.tokenA.displayName} + {onChainPosition.totalTokenB.toFixed(2)} {pool.tokenB.displayName}
                      </p>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Investido em: {new Date(userDeposit.createdAt).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  onClick={() => {
                    setSelectedPool(pool.key);
                    setShowDepositDialog(true);
                  }}
                  disabled={isDepositing}
                >
                  Depositar
                </Button>
                {userDeposit && (
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => withdraw(pool.key)}
                    disabled={isWithdrawing}
                  >
                    {isWithdrawing ? (
                      <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />Resgatando...</>
                    ) : (
                      'Resgatar'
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
        Rendimentos baseados no volume das últimas 24 horas. Valores podem variar.
      </p>

      {/* Deposit dialog */}
      <Dialog open={showDepositDialog} onOpenChange={setShowDepositDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Depositar em {selectedPoolInfo?.tokenA.displayName}/{selectedPoolInfo?.tokenB.displayName}
            </DialogTitle>
            <DialogDescription>
              Informe os valores que deseja depositar neste par de moedas
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label>{selectedPoolInfo?.tokenA.displayName || 'Token A'}</Label>
                <span className="text-xs text-muted-foreground">
                  Disponível: {balA.toFixed(selectedPoolInfo?.tokenA.symbol === 'SOL' ? 4 : 2)} {selectedPoolInfo?.tokenA.displayName}
                </span>
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="0,00"
                  value={amountA}
                  onChange={e => setAmountA(e.target.value)}
                  className={exceedsA ? 'border-destructive' : ''}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAmountA(maxA > 0 ? maxA.toFixed(selectedPoolInfo?.tokenA.symbol === 'SOL' ? 6 : 4) : '0')}
                  disabled={maxA <= 0}
                >
                  Máx
                </Button>
              </div>
              {selectedPoolInfo?.tokenA.symbol === 'SOL' && (
                <p className="text-xs text-muted-foreground mt-1">
                  Máximo depositável: {maxA.toFixed(4)} SOL (reserva de ~{LIQUIDITY_SOL_BUFFER.toFixed(2)} SOL para taxa de rede e aluguel da posição)
                </p>
              )}
              {exceedsA && (
                <p className="text-xs text-destructive mt-1">
                  {selectedPoolInfo?.tokenA.symbol === 'SOL'
                    ? `Valor acima do máximo. Reduza para até ${maxA.toFixed(4)} SOL.`
                    : `Saldo insuficiente. Você tem ${balA.toFixed(4)} ${selectedPoolInfo?.tokenA.displayName}.`}
                </p>
              )}
              {!exceedsA && belowMinA && (
                <p className="text-xs text-destructive mt-1">
                  Valor mínimo: {minA} {selectedPoolInfo?.tokenA.displayName} (necessário para cobrir taxas e aluguel da rede).
                </p>
              )}
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label>{selectedPoolInfo?.tokenB.displayName || 'Token B'}</Label>
                <span className="text-xs text-muted-foreground">
                  Disponível: {balB.toFixed(selectedPoolInfo?.tokenB.symbol === 'SOL' ? 4 : 2)} {selectedPoolInfo?.tokenB.displayName}
                </span>
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="0,00"
                  value={amountB}
                  onChange={e => setAmountB(e.target.value)}
                  className={exceedsB ? 'border-destructive' : ''}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAmountB(maxB > 0 ? maxB.toFixed(selectedPoolInfo?.tokenB.symbol === 'SOL' ? 6 : 4) : '0')}
                  disabled={maxB <= 0}
                >
                  Máx
                </Button>
              </div>
              {selectedPoolInfo?.tokenB.symbol === 'SOL' && (
                <p className="text-xs text-muted-foreground mt-1">
                  Máximo depositável: {maxB.toFixed(4)} SOL (reserva de ~{LIQUIDITY_SOL_BUFFER.toFixed(2)} SOL para taxa de rede e aluguel da posição)
                </p>
              )}
              {exceedsB && (
                <p className="text-xs text-destructive mt-1">
                  {selectedPoolInfo?.tokenB.symbol === 'SOL'
                    ? `Valor acima do máximo. Reduza para até ${maxB.toFixed(4)} SOL.`
                    : `Saldo insuficiente. Você tem ${balB.toFixed(4)} ${selectedPoolInfo?.tokenB.displayName}.`}
                </p>
              )}
              {!exceedsB && belowMinB && (
                <p className="text-xs text-destructive mt-1">
                  Valor mínimo: {minB} {selectedPoolInfo?.tokenB.displayName} (necessário para cobrir taxas e aluguel da rede).
                </p>
              )}
            </div>

            {amountA && amountB && parseFloat(amountA) > 0 && parseFloat(amountB) > 0 && (() => {
              const apy = selectedPoolInfo && selectedPoolInfo.estimatedApy > 0 ? selectedPoolInfo.estimatedApy / 100 : 0.10;
              const totalUsd = parseFloat(amountA) + parseFloat(amountB);
              const gain1m = totalUsd * (apy / 12);
              const gain6m = totalUsd * (apy / 2);
              const gain1y = totalUsd * apy;
              const fmt = (v: number) => (v * usdBrl).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

              return (
                <div className="rounded-lg bg-muted/50 p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Rendimento estimado</span>
                    <span>{selectedPoolInfo && selectedPoolInfo.estimatedApy > 0 ? `~${selectedPoolInfo.estimatedApy.toFixed(1)}% estimado ao ano` : 'Rendimento variável (~10%)'}</span>
                  </div>
                  <div className="border-t border-border pt-2 space-y-1">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Ganho estimado:</p>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Em 1 mês</span>
                      <span className="text-accent font-medium">+{fmt(gain1m)} estimado</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Em 6 meses</span>
                      <span className="text-accent font-medium">+{fmt(gain6m)} estimado</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Em 1 ano</span>
                      <span className="text-accent font-medium">+{fmt(gain1y)} estimado</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Simulação baseada no rendimento atual do par. O rendimento varia conforme o volume de trocas e pode ser maior ou menor.
                  </p>
                </div>
              );
            })()}

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowDepositDialog(false)}>
                Cancelar
              </Button>
              <Button
                className="flex-1"
                onClick={handleDeposit}
                disabled={isDepositing || !amountA || !amountB || exceedsA || exceedsB || belowMinA || belowMinB}
              >
                {isDepositing ? (
                  <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />Depositando...</>
                ) : (
                  'Confirmar Depósito'
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
