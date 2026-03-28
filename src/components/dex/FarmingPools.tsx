import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { TrendingUp, Wallet, RefreshCw, Clock } from 'lucide-react';
import { useMeteoraFarming } from '@/hooks/useMeteoraFarming';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { PoolKey } from '@/services/solana/meteoraFarming';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';

export const FarmingPools = () => {
  const { isConnected } = useUnifiedWallet();
  const {
    pools,
    isLoading,
    isDepositing,
    isWithdrawing,
    autoCompoundSettings,
    poolEarnings,
    deposit,
    withdraw,
    toggleAutoCompound,
    getPoolDeposit,
  } = useMeteoraFarming();

  const [showDepositDialog, setShowDepositDialog] = useState(false);
  const [selectedPool, setSelectedPool] = useState<PoolKey | null>(null);
  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const { rate: usdBrlRate } = useUsdBrlRate();

  const farmingSimulation = useMemo(() => {
    const a = parseFloat(amountA);
    const b = parseFloat(amountB);
    if ((!a || a <= 0) && (!b || b <= 0)) return null;
    const totalUsdc = (a || 0) + (b || 0);
    const poolInfo = selectedPool ? pools.find(p => p.key === selectedPool) : null;
    const apy = (poolInfo?.estimatedApy && poolInfo.estimatedApy > 0) ? poolInfo.estimatedApy / 100 : 0.15;
    const gain1m = totalUsdc * (apy / 12);
    const gain6m = totalUsdc * (apy / 2);
    const gain1y = totalUsdc * apy;
    const brl1m = usdBrlRate ? gain1m * usdBrlRate : null;
    const brl6m = usdBrlRate ? gain6m * usdBrlRate : null;
    const brl1y = usdBrlRate ? gain1y * usdBrlRate : null;
    return { brl1m, brl6m, brl1y };
  }, [amountA, amountB, selectedPool, pools, usdBrlRate]);

  if (!isConnected) {
    return (
      <Card className="p-8 text-center">
        <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h2 className="text-2xl font-bold mb-4">Conecte sua carteira Whaile para começar</h2>
        <p className="text-muted-foreground">
          Você precisa conectar uma carteira para usar os grupos de investimento.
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

  return (
    <div className="space-y-6">
      {/* Explanatory text */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground leading-relaxed">
            Deposite nos grupos de investimento e ganhe rendimento todo dia. Ative o Reinvestimento
            Automático e seus ganhos trabalham por você — juros sobre juros sem esforço.
          </p>
        </CardContent>
      </Card>

      {/* Pool cards */}
      {pools.map(pool => {
        const userDeposit = getPoolDeposit(pool.key);
        const autoCompound = autoCompoundSettings[pool.key] || false;

        return (
          <Card key={pool.key}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                {pool.name}
              </CardTitle>
              <CardDescription>
                Rendimento estimado: ~{pool.estimatedApy}% ao ano
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* User deposit info */}
              {userDeposit && (
                <div className="grid grid-cols-2 gap-4 p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="text-xs text-muted-foreground">Saldo depositado</p>
                    <p className="text-sm font-semibold">
                      {userDeposit.totalA.toFixed(4)} {pool.tokenA.symbol} + {userDeposit.totalB.toFixed(2)} {pool.tokenB.symbol}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Rendimento acumulado</p>
                    <p className="text-sm font-semibold text-accent">
                      {poolEarnings[pool.key]
                        ? `+${poolEarnings[pool.key]!.tokenA.toFixed(4)} ${pool.tokenA.symbol} / +${poolEarnings[pool.key]!.tokenB.toFixed(2)} ${pool.tokenB.symbol}`
                        : 'Carregando...'}
                    </p>
                  </div>
                </div>
              )}

              {/* Auto-compound toggle */}
              <div className="space-y-2 p-3 rounded-lg border border-border">
                <div className="flex items-center justify-between">
                  <Label htmlFor={`auto-${pool.key}`} className="text-sm font-medium cursor-pointer">
                    Reinvestimento Automático
                  </Label>
                  <Switch
                    id={`auto-${pool.key}`}
                    checked={autoCompound}
                    onCheckedChange={(checked) => toggleAutoCompound(pool.key, checked)}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {autoCompound
                    ? 'Seu rendimento é reinvestido automaticamente toda vez que você acessa a Whaile — gerando juros sobre juros sem esforço.'
                    : 'Seu rendimento fica disponível para resgatar quando quiser'}
                </p>
                {autoCompound && userDeposit?.lastCompoundAt && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span>
                      Último reinvestimento: {formatDistanceToNow(new Date(userDeposit.lastCompoundAt), { addSuffix: true, locale: ptBR })}
                    </span>
                  </div>
                )}
              </div>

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

      {/* Deposit dialog */}
      <Dialog open={showDepositDialog} onOpenChange={setShowDepositDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Depositar em {selectedPool}</DialogTitle>
            <DialogDescription>
              Informe os valores que deseja depositar neste grupo de investimento
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>{selectedPoolInfo?.tokenA.symbol || 'Token A'}</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={amountA}
                onChange={e => setAmountA(e.target.value)}
              />
            </div>
            <div>
              <Label>{selectedPoolInfo?.tokenB.symbol || 'Token B'}</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={amountB}
                onChange={e => setAmountB(e.target.value)}
              />
            </div>
            {farmingSimulation && (
              <div className="p-4 rounded-lg bg-accent/10 border border-accent/20 space-y-2">
                <h5 className="text-sm font-semibold text-foreground">Ganho estimado</h5>
                <div className="grid grid-cols-3 gap-2">
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Em 1 mês</p>
                    <p className="text-sm font-bold text-accent">
                      {farmingSimulation.brl1m !== null ? `+R$ ${farmingSimulation.brl1m.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '...'}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Em 6 meses</p>
                    <p className="text-sm font-bold text-accent">
                      {farmingSimulation.brl6m !== null ? `+R$ ${farmingSimulation.brl6m.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '...'}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Em 1 ano</p>
                    <p className="text-sm font-bold text-accent">
                      {farmingSimulation.brl1y !== null ? `+R$ ${farmingSimulation.brl1y.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '...'}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground text-center italic">
                  Simulação baseada no rendimento atual do grupo. O rendimento varia conforme o volume de trocas e pode ser maior ou menor.
                </p>
              </div>
            )}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowDepositDialog(false)}>
                Cancelar
              </Button>
              <Button
                className="flex-1"
                onClick={handleDeposit}
                disabled={isDepositing || !amountA || !amountB}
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
