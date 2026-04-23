/**
 * LiquidityZapInDialog
 *
 * Single-input (BRL) deposit experience for a Meteora DLMM pair. The user
 * picks a source token (SOL/USDC/USDT) and a Real amount; the system handles
 * the two Jupiter swaps and the addLiquidity call internally.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle2, Loader2, AlertTriangle, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMeteoraZapIn } from '@/hooks/useMeteoraZapIn';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { LIQUIDITY_SOL_BUFFER, LiquidityPoolKey, LiquidityPoolInfo } from '@/services/solana/meteoraLiquidity';
import { ZapInPreview, ZapSourceToken } from '@/services/solana/meteoraZapIn';

interface Props {
  open: boolean;
  onClose: () => void;
  pool: LiquidityPoolInfo | null;
  onSuccess: () => void;
}

const SOURCE_OPTIONS: ZapSourceToken[] = ['SOL', 'USDC', 'USDT'];

export const LiquidityZapInDialog: React.FC<Props> = ({ open, onClose, pool, onSuccess }) => {
  const {
    isPreviewing, isExecuting, progress,
    solBalance, usdcBalance, usdtBalance,
    buildPreview, execute, suggestSource, getSolUsdPrice, resetProgress,
    refreshOnchain,
  } = useMeteoraZapIn();
  const { rate: usdBrl } = useUsdBrlRate();

  const [brlAmount, setBrlAmount] = useState('');
  const [source, setSource] = useState<ZapSourceToken>('SOL');
  const [solUsd, setSolUsd] = useState<number>(0);
  const [preview, setPreview] = useState<ZapInPreview | null>(null);
  const [autoPickedSource, setAutoPickedSource] = useState(false);

  const usdBrlSafe = usdBrl ?? 5;

  // Reset on open + refresh on-chain balances so modal matches Personal Portfolio.
  useEffect(() => {
    if (open) {
      setBrlAmount('');
      setPreview(null);
      setAutoPickedSource(false);
      resetProgress();
      getSolUsdPrice().then(setSolUsd).catch(() => setSolUsd(0));
      refreshOnchain().catch(() => {});
    }
  }, [open, getSolUsdPrice, resetProgress, refreshOnchain]);

  // Auto-pick best source on first amount entry
  useEffect(() => {
    const amount = parseFloat(brlAmount);
    if (!autoPickedSource && amount > 0 && solUsd > 0) {
      const suggested = suggestSource(amount, usdBrlSafe, solUsd);
      if (suggested) {
        setSource(suggested);
        setAutoPickedSource(true);
      }
    }
  }, [brlAmount, autoPickedSource, suggestSource, usdBrlSafe, solUsd]);

  // Convert BRL → source token amount
  const sourceAmount = useMemo(() => {
    const brl = parseFloat(brlAmount);
    if (!brl || brl <= 0) return 0;
    const usd = brl / usdBrlSafe;
    if (source === 'USDC' || source === 'USDT') return usd;
    if (source === 'SOL' && solUsd > 0) return usd / solUsd;
    return 0;
  }, [brlAmount, source, usdBrlSafe, solUsd]);

  // Available balance for selected source (after SOL buffer)
  const sourceBalance = useMemo(() => {
    if (source === 'SOL') return Math.max(0, solBalance - LIQUIDITY_SOL_BUFFER);
    if (source === 'USDC') return usdcBalance;
    return usdtBalance;
  }, [source, solBalance, usdcBalance, usdtBalance]);

  const sourceBalanceBrl = useMemo(() => {
    if (source === 'USDC' || source === 'USDT') return sourceBalance * usdBrlSafe;
    return sourceBalance * solUsd * usdBrlSafe;
  }, [sourceBalance, source, usdBrlSafe, solUsd]);

  const exceedsBalance = sourceAmount > sourceBalance + 1e-9;

  // Debounced preview fetch
  useEffect(() => {
    if (!pool || !sourceAmount || sourceAmount <= 0 || exceedsBalance) {
      setPreview(null);
      return;
    }
    const handle = setTimeout(async () => {
      const p = await buildPreview(
        { tokenA: pool.tokenA, tokenB: pool.tokenB },
        source,
        sourceAmount,
      );
      setPreview(p);
    }, 600);
    return () => clearTimeout(handle);
  }, [pool, source, sourceAmount, exceedsBalance, buildPreview]);

  const handleConfirm = async () => {
    if (!pool || !preview) return;
    const ok = await execute({
      poolKey: pool.key as LiquidityPoolKey,
      pool: { tokenA: pool.tokenA, tokenB: pool.tokenB },
      source,
      sourceAmount,
      preview,
    });
    if (ok) {
      onSuccess();
      onClose();
    }
  };

  const fmtBrl = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const apy = pool && pool.estimatedApy > 0 ? pool.estimatedApy / 100 : 0.10;
  const brlNum = parseFloat(brlAmount) || 0;
  const gain1m = brlNum * (apy / 12);
  const gain6m = brlNum * (apy / 2);
  const gain1y = brlNum * apy;

  // Min deposit: ~R$5 to cover rent and dust
  const belowMin = brlNum > 0 && brlNum < 5;

  const stepLabel = (s: typeof progress[number]) => {
    if (s.step === 'swap-a') return `Convertendo para ${pool?.tokenA.displayName}`;
    if (s.step === 'swap-b') return `Convertendo para ${pool?.tokenB.displayName}`;
    return 'Depositando na liquidez';
  };

  const sourceFeeNotice = source === 'SOL'
    ? `Reservaremos ~${LIQUIDITY_SOL_BUFFER.toFixed(2)} SOL para taxa de rede.`
    : `Você precisa ter ao menos ${LIQUIDITY_SOL_BUFFER.toFixed(2)} SOL na carteira para a taxa de rede.`;

  // Helpers for per-source balance display in the segmented selector.
  const balanceFor = (opt: ZapSourceToken): number => {
    if (opt === 'SOL') return Math.max(0, solBalance - LIQUIDITY_SOL_BUFFER);
    if (opt === 'USDC') return usdcBalance;
    return usdtBalance;
  };
  const fmtTokenBalance = (opt: ZapSourceToken): string => {
    const v = balanceFor(opt);
    return opt === 'SOL' ? v.toFixed(4) : v.toFixed(2);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!isExecuting) !v && onClose(); }}>
      <DialogContent
        className="max-w-md liquidity-zap-dialog"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>
            Depositar em {pool?.tokenA.displayName}/{pool?.tokenB.displayName}
          </DialogTitle>
          <DialogDescription>
            Informe quanto quer investir em reais. O sistema cuida do resto.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* BRL input */}
          <div>
            <Label>Quanto quer investir? (em R$)</Label>
            <div className="relative mt-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">R$</span>
              <Input
                type="number"
                placeholder="100,00"
                value={brlAmount}
                onChange={(e) => setBrlAmount(e.target.value)}
                disabled={isExecuting}
                className="pl-9 text-lg"
              />
            </div>
            {belowMin && (
              <p className="text-xs text-destructive mt-1">
                Valor mínimo: R$ 5,00 (necessário para cobrir taxas e aluguel da posição).
              </p>
            )}
          </div>

          {/* Source selector — segmented control (no portal, no flicker, mobile-friendly) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <Label>Pagar com</Label>
              <span className="text-xs text-muted-foreground">
                Saldo: {fmtBrl(sourceBalanceBrl)}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SOURCE_OPTIONS.map((opt) => {
                const active = source === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={isExecuting}
                    onClick={() => { setSource(opt); setAutoPickedSource(true); }}
                    className={cn(
                      'flex flex-col items-center justify-center gap-0.5 rounded-md border px-2 py-2 text-sm transition-colors',
                      'disabled:opacity-50 disabled:cursor-not-allowed',
                      active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background hover:bg-muted'
                    )}
                  >
                    <span className="font-semibold">{opt}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {fmtTokenBalance(opt)}
                    </span>
                  </button>
                );
              })}
            </div>
            {sourceAmount > 0 && (
              <p className="text-xs text-muted-foreground mt-2">
                Equivale a ~{sourceAmount.toFixed(source === 'SOL' ? 4 : 2)} {source}. {sourceFeeNotice}
              </p>
            )}
            {exceedsBalance && (
              <p className="text-xs text-destructive mt-1">
                Saldo de {source} insuficiente. Disponível: {fmtBrl(sourceBalanceBrl)}.
              </p>
            )}
          </div>

          {/* Preview card */}
          {brlNum > 0 && !belowMin && !exceedsBalance && (
            <div className="rounded-lg bg-muted/50 p-3 space-y-2 text-sm">
              {isPreviewing && !preview && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" /> Calculando preview...
                </div>
              )}
              {preview && (
                <>
                  <p className="text-xs font-medium text-muted-foreground">Como o seu depósito será dividido:</p>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1">
                      <ArrowRight className="w-3 h-3" />
                      {preview.amountAEstimated.toFixed(pool?.tokenA.symbol === 'SOL' ? 4 : 4)} {pool?.tokenA.displayName}
                    </span>
                    <span className="text-muted-foreground">+</span>
                    <span className="flex items-center gap-1">
                      <ArrowRight className="w-3 h-3" />
                      {preview.amountBEstimated.toFixed(pool?.tokenB.symbol === 'SOL' ? 4 : 4)} {pool?.tokenB.displayName}
                    </span>
                  </div>
                  {preview.totalPriceImpactPct > 1 && (
                    <p className="text-xs text-warning flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      Impacto de preço: ~{preview.totalPriceImpactPct.toFixed(2)}%
                    </p>
                  )}
                  {preview.warnings.map((w, i) => (
                    <p key={i} className="text-xs text-destructive">{w}</p>
                  ))}
                </>
              )}
            </div>
          )}

          {/* Yield simulation */}
          {brlNum > 0 && !belowMin && (
            <div className="rounded-lg bg-muted/50 p-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento estimado</span>
                <span>
                  {pool && pool.estimatedApy > 0
                    ? `~${pool.estimatedApy.toFixed(1)}% ao ano`
                    : 'Rendimento variável (~10%)'}
                </span>
              </div>
              <div className="border-t border-border pt-2 space-y-1">
                <p className="text-xs font-medium text-muted-foreground mb-1">Ganho estimado:</p>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Em 1 mês</span>
                  <span className="text-accent font-medium">+{fmtBrl(gain1m)} estimado</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Em 6 meses</span>
                  <span className="text-accent font-medium">+{fmtBrl(gain6m)} estimado</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Em 1 ano</span>
                  <span className="text-accent font-medium">+{fmtBrl(gain1y)} estimado</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Taxa Whaile de 5% sobre o rendimento será descontada no resgate.
              </p>
            </div>
          )}

          {/* Execution progress */}
          {progress.length > 0 && (
            <div className="rounded-lg border border-border p-3 space-y-2 text-sm">
              <p className="text-xs font-medium text-muted-foreground">Andamento da operação</p>
              {progress.map((s, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  {s.state === 'done' && <CheckCircle2 className="w-4 h-4 text-accent" />}
                  {s.state === 'running' && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
                  {s.state === 'pending' && <div className="w-4 h-4 rounded-full border border-muted-foreground/30" />}
                  {s.state === 'error' && <AlertTriangle className="w-4 h-4 text-destructive" />}
                  <span className={s.state === 'done' ? 'text-muted-foreground line-through' : ''}>
                    {stepLabel(s)}
                  </span>
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                Você precisará confirmar {progress.length} transações na sua carteira.
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={onClose} disabled={isExecuting} className="flex-1">
              Cancelar
            </Button>
            <Button
              className="flex-1"
              onClick={handleConfirm}
              disabled={
                isExecuting ||
                isPreviewing ||
                !preview ||
                belowMin ||
                exceedsBalance ||
                (preview?.warnings.length ?? 0) > 0
              }
            >
              {isExecuting ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processando...</>
              ) : (
                'Confirmar depósito'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
