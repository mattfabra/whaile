/**
 * FarmingZapInDialog
 *
 * Mesmo motor de Zap-In da Liquidez (Jupiter + Meteora addLiquidity), mas
 * posicionado como "Cofre Automático":
 *   - Ativa auto_compound = true por padrão na persistência.
 *   - Usa o prefixo de pool nativo do farming (sem `liq-`) para que o hook
 *     `useMeteoraFarming` reconheça o depósito e dispare o auto-compound.
 *   - Comunicação focada em "deposite e esqueça".
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle2, Loader2, AlertTriangle, ArrowRight, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMeteoraZapIn } from '@/hooks/useMeteoraZapIn';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { LIQUIDITY_SOL_BUFFER, LiquidityPoolKey } from '@/services/solana/meteoraLiquidity';
import { ZapInPreview, ZapSourceToken } from '@/services/solana/meteoraZapIn';
import { FarmingPoolInfo, FARMING_SOL_BUFFER, PoolKey } from '@/services/solana/meteoraFarming';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { fillMessage } from '@/lib/i18n/messages';

interface Props {
  open: boolean;
  onClose: () => void;
  pool: FarmingPoolInfo | null;
  onSuccess: () => void;
}

const SOURCE_OPTIONS: ZapSourceToken[] = ['SOL', 'USDC', 'USDT'];
// Buffer efetivo: usa o maior entre o de liquidez e o do farming
const COFRE_SOL_BUFFER = Math.max(LIQUIDITY_SOL_BUFFER, FARMING_SOL_BUFFER);

export const FarmingZapInDialog: React.FC<Props> = ({ open, onClose, pool, onSuccess }) => {
  const { t } = useLanguage();
  const {
    isPreviewing, isExecuting, progress,
    solBalance, usdcBalance, usdtBalance,
    buildPreview, execute, suggestSource, getSolUsdPrice, resetProgress,
  } = useMeteoraZapIn();
  const { rate: usdBrl } = useUsdBrlRate();

  const [brlAmount, setBrlAmount] = useState('');
  const [source, setSource] = useState<ZapSourceToken>('SOL');
  const [solUsd, setSolUsd] = useState<number>(0);
  const [preview, setPreview] = useState<ZapInPreview | null>(null);
  const [autoPickedSource, setAutoPickedSource] = useState(false);

  const usdBrlSafe = usdBrl ?? 5;

  const poolHasSol = useMemo(() => {
    if (!pool) return false;
    return pool.tokenA.symbol === 'SOL' || pool.tokenB.symbol === 'SOL';
  }, [pool]);

  useEffect(() => {
    if (open) {
      setBrlAmount('');
      setPreview(null);
      setAutoPickedSource(false);
      resetProgress();
      getSolUsdPrice().then(setSolUsd).catch(() => setSolUsd(0));
      if (pool && !poolHasSol) {
        if (usdcBalance > 0) setSource('USDC');
        else if (usdtBalance > 0) setSource('USDT');
        else setSource('SOL');
      } else {
        setSource('SOL');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    const amount = parseFloat(brlAmount);
    if (!autoPickedSource && amount > 0 && solUsd > 0) {
      const suggested = suggestSource(amount, usdBrlSafe, solUsd, poolHasSol);
      if (suggested) {
        setSource(suggested);
        setAutoPickedSource(true);
      }
    }
  }, [brlAmount, autoPickedSource, suggestSource, usdBrlSafe, solUsd, poolHasSol]);

  const sourceAmount = useMemo(() => {
    const brl = parseFloat(brlAmount);
    if (!brl || brl <= 0) return 0;
    const usd = brl / usdBrlSafe;
    if (source === 'USDC' || source === 'USDT') return usd;
    if (source === 'SOL' && solUsd > 0) return usd / solUsd;
    return 0;
  }, [brlAmount, source, usdBrlSafe, solUsd]);

  const sourceBalance = useMemo(() => {
    if (source === 'SOL') return Math.max(0, solBalance - COFRE_SOL_BUFFER);
    if (source === 'USDC') return usdcBalance;
    return usdtBalance;
  }, [source, solBalance, usdcBalance, usdtBalance]);

  const balancesBrl = useMemo(() => ({
    SOL: Math.max(0, solBalance - COFRE_SOL_BUFFER) * solUsd * usdBrlSafe,
    USDC: usdcBalance * usdBrlSafe,
    USDT: usdtBalance * usdBrlSafe,
  }), [solBalance, usdcBalance, usdtBalance, solUsd, usdBrlSafe]);

  const exceedsBalance = sourceAmount > sourceBalance + 1e-9;

  const solUsedInPosition = source === 'SOL' ? sourceAmount : 0;
  const solAfterPosition = solBalance - solUsedInPosition;
  const solInsufficient = solAfterPosition < COFRE_SOL_BUFFER - 1e-9;

  useEffect(() => {
    if (!pool || !sourceAmount || sourceAmount <= 0 || exceedsBalance || solInsufficient) {
      setPreview(null);
      return;
    }
    const handle = setTimeout(async () => {
      const p = await buildPreview(
        { tokenA: { ...pool.tokenA, displayName: pool.tokenA.symbol }, tokenB: { ...pool.tokenB, displayName: pool.tokenB.symbol } },
        source,
        sourceAmount,
      );
      setPreview(p);
    }, 600);
    return () => clearTimeout(handle);
  }, [pool, source, sourceAmount, exceedsBalance, solInsufficient, buildPreview]);

  const handleConfirm = async () => {
    if (!pool || !preview) return;
    const previewErrors = preview.errors ?? [];
    if (previewErrors.length > 0) {
      toast.error(previewErrors[0] || t('liq.quoteFail'));
      return;
    }
    if (solInsufficient) {
      toast.error(
        fillMessage(t('farm.solToast'), COFRE_SOL_BUFFER.toFixed(2), solBalance.toFixed(4)),
        { duration: 8000 }
      );
      return;
    }
    const ok = await execute({
      poolKey: pool.key as unknown as LiquidityPoolKey, // mesma string de pool address compartilhada Liq/Farming
      pool: { tokenA: { ...pool.tokenA, displayName: pool.tokenA.symbol }, tokenB: { ...pool.tokenB, displayName: pool.tokenB.symbol } },
      source,
      sourceAmount,
      preview,
      persistAs: {
        poolName: pool.key as PoolKey, // sem prefixo reconhecido pelo hook do farming
        autoCompound: true,            // CARACTERÍSTICA-CHAVE do Cofre
      },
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
  const dailyRate = apy / 365;
  const gain1m = brlNum * (Math.pow(1 + dailyRate, 30) - 1);
  const gain6m = brlNum * (Math.pow(1 + dailyRate, 182) - 1);
  const gain1y = brlNum * (Math.pow(1 + dailyRate, 365) - 1);

  const belowMin = brlNum > 0 && brlNum < 5;
  const previewErrors = preview?.errors ?? [];
  const hasPreviewErrors = previewErrors.length > 0;

  const stepLabel = (s: typeof progress[number]) => {
    if (s.step === 'swap-a') return fillMessage(t('liq.convertingTo'), pool?.tokenA.symbol ?? '');
    if (s.step === 'swap-b') return fillMessage(t('liq.convertingTo'), pool?.tokenB.symbol ?? '');
    return t('farm.depositingVault');
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!isExecuting) !v && onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            {fillMessage(t('farm.depositVault'), pool?.tokenA.symbol ?? '', pool?.tokenB.symbol ?? '')}
          </DialogTitle>
          <DialogDescription>
            {t('farm.vaultDesc')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Auto-compound highlight */}
          <div className="rounded-lg border border-accent/30 bg-accent/5 p-3 flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
            <p className="text-xs text-foreground">
              <span className="font-semibold">{t('farm.autoCompoundOn')}</span>{' '}
              <span className="text-muted-foreground">
                {t('farm.autoCompoundBody')}
              </span>
            </p>
          </div>

          {solInsufficient && (
            <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-warning mt-0.5 flex-shrink-0" />
              <div className="text-xs text-foreground space-y-1">
                <p className="font-semibold">{t('farm.solInsufficientTitle')}</p>
                <p className="text-muted-foreground">
                  {fillMessage(t('farm.solNeedBody'), COFRE_SOL_BUFFER.toFixed(2), source === 'SOL' ? t('farm.solNeedBeyond') : t('farm.solNeedFees'), solBalance.toFixed(4))}
                </p>
              </div>
            </div>
          )}

          <div>
            <Label>{t('liq.howMuchBrl')}</Label>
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
                {t('farm.minBrl')}
              </p>
            )}
          </div>

          <div>
            <Label className="mb-1 block">{t('common.payWith')}</Label>
            <div className="grid grid-cols-3 gap-2">
              {SOURCE_OPTIONS.map(opt => {
                const isActive = source === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={isExecuting}
                    onClick={() => setSource(opt)}
                    className={cn(
                      'rounded-md border px-2 py-2 text-center transition-colors',
                      'disabled:opacity-50 disabled:cursor-not-allowed',
                      isActive
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-background hover:bg-accent hover:text-accent-foreground',
                    )}
                  >
                    <div className="text-sm font-semibold">{opt}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      {fmtBrl(balancesBrl[opt])}
                    </div>
                  </button>
                );
              })}
            </div>
            {sourceAmount > 0 && (
              <p className="text-xs text-muted-foreground mt-2">
                {fillMessage(t('liq.equalsApprox'), sourceAmount.toFixed(source === 'SOL' ? 4 : 2), source)}.
                {source === 'SOL'
                  ? ` ${fillMessage(t('farm.reserveSol'), COFRE_SOL_BUFFER.toFixed(2))}`
                  : ` ${fillMessage(t('farm.needFreeSol'), COFRE_SOL_BUFFER.toFixed(2))}`}
              </p>
            )}
            {source === 'SOL' && solUsd === 0 && (
              <p className="text-xs text-warning mt-1 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> {t('liq.loadingSolPrice')}
              </p>
            )}
            {exceedsBalance && !solInsufficient && (
              <p className="text-xs text-destructive mt-1">
                {fillMessage(t('farm.insufficientSource'), source, fmtBrl(balancesBrl[source]))}
              </p>
            )}
          </div>

          {brlNum > 0 && !belowMin && !exceedsBalance && !solInsufficient && (
            <div className="rounded-lg bg-muted/50 p-3 space-y-2 text-sm">
              {isPreviewing && !preview && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" /> {t('farm.calculatingPreview')}
                </div>
              )}
              {preview && (
                <>
                  <p className="text-xs font-medium text-muted-foreground">{t('farm.splitHow')}</p>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1">
                      <ArrowRight className="w-3 h-3" />
                      {preview.amountAEstimated.toFixed(4)} {pool?.tokenA.symbol}
                    </span>
                    <span className="text-muted-foreground">+</span>
                    <span className="flex items-center gap-1">
                      <ArrowRight className="w-3 h-3" />
                      {preview.amountBEstimated.toFixed(4)} {pool?.tokenB.symbol}
                    </span>
                  </div>
                  {preview.totalPriceImpactPct > 1 && (
                    <p className="text-xs text-warning flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      {fillMessage(t('liq.priceImpact'), preview.totalPriceImpactPct.toFixed(2))}
                    </p>
                  )}
                  {preview.warnings.map((w, i) => (
                    <p key={i} className="text-xs text-warning">{w}</p>
                  ))}
                  {previewErrors.map((err, i) => (
                    <p key={i} className="text-xs text-destructive flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      {err}
                    </p>
                  ))}
                </>
              )}
            </div>
          )}

          {brlNum > 0 && !belowMin && (
            <div className="rounded-lg bg-muted/50 p-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('farm.estYield')}</span>
                <span>
                  {pool && pool.estimatedApy > 0
                    ? fillMessage(t('farm.perYearApy'), pool.estimatedApy.toFixed(1))
                    : t('farm.variableYield10')}
                </span>
              </div>
              <div className="border-t border-border pt-2 space-y-1">
                <p className="text-xs font-medium text-muted-foreground mb-1">{t('farm.estGainCompound')}</p>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{t('farm.in1Month')}</span>
                  <span className="text-success font-medium">+{fmtBrl(gain1m)} {t('farm.estimated')}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{t('farm.in6Months')}</span>
                  <span className="text-success font-medium">+{fmtBrl(gain6m)} {t('farm.estimated')}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{t('farm.in1Year')}</span>
                  <span className="text-success font-medium">+{fmtBrl(gain1y)} {t('farm.estimated')}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {t('farm.feeOnRedeem')}
              </p>
            </div>
          )}

          {progress.length > 0 && (
            <div className="rounded-lg border border-border p-3 space-y-2 text-sm">
              <p className="text-xs font-medium text-muted-foreground">{t('liq.progress')}</p>
              {progress.map((s, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  {s.state === 'done' && <CheckCircle2 className="w-4 h-4 text-success" />}
                  {s.state === 'running' && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
                  {s.state === 'pending' && <div className="w-4 h-4 rounded-full border border-muted-foreground/30" />}
                  {s.state === 'error' && <AlertTriangle className="w-4 h-4 text-destructive" />}
                  <span className={s.state === 'done' ? 'text-muted-foreground line-through' : ''}>
                    {stepLabel(s)}
                  </span>
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                {fillMessage(t('liq.confirmNTx'), progress.length)}
              </p>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={onClose} disabled={isExecuting} className="flex-1">
              {t('common.cancel')}
            </Button>
            <Button
              className="flex-1"
              onClick={handleConfirm}
              disabled={
                isExecuting ||
                isPreviewing ||
                !preview ||
                hasPreviewErrors ||
                belowMin ||
                exceedsBalance ||
                solInsufficient ||
                (source === 'SOL' && solUsd === 0)
              }
            >
              {isExecuting ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{t('common.processing')}</>
              ) : (
                t('farm.depositCta')
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
