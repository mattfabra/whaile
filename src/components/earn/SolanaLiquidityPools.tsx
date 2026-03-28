import React, { useState } from 'react';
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
import { LiquidityPoolKey } from '@/services/solana/meteoraLiquidity';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const SolanaLiquidityPools = () => {
  const { isConnected } = useUnifiedWallet();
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
              <Label>{selectedPoolInfo?.tokenA.displayName || 'Token A'}</Label>
              <Input
                type="number"
                placeholder="0,00"
                value={amountA}
                onChange={e => setAmountA(e.target.value)}
              />
            </div>
            <div>
              <Label>{selectedPoolInfo?.tokenB.displayName || 'Token B'}</Label>
              <Input
                type="number"
                placeholder="0,00"
                value={amountB}
                onChange={e => setAmountB(e.target.value)}
              />
            </div>

            {amountA && amountB && parseFloat(amountA) > 0 && parseFloat(amountB) > 0 && (
              <div className="rounded-lg bg-muted/50 p-3 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rendimento estimado</span>
                  <span>{selectedPoolInfo && selectedPoolInfo.estimatedApy > 0 ? `~${selectedPoolInfo.estimatedApy.toFixed(1)}% estimado ao ano` : 'Rendimento variável'}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Rendimentos passados não garantem resultados futuros.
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
