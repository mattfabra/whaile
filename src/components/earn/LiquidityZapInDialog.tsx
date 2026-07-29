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
import { LiquidityPoolKey, LiquidityPoolInfo } from '@/services/solana/meteoraLiquidity';
import {
  LIQUIDITY_SOL_TOTAL_RESERVE,
  LIQUIDITY_MIN_HARD_BRL,
  LIQUIDITY_MIN_RECOMMENDED_BRL,
  LIQUIDITY_FIXED_COST_SOL_ESTIMATE,
} from '@/services/solana/meteoraZapIn';


import { ZapInPreview, ZapSourceToken } from '@/services/solana/meteoraZapIn';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onClose: () => void;
  pool: LiquidityPoolInfo | null;
  onSuccess: () => void;
  /** Optional external executor used by Alfred so the wrapper can close globally after signing. */
  onExecute?: () => Promise<void>;
  /** Optional pre-fill: source token (used when opened from Alfred) */
  initialSource?: ZapSourceToken;
  /** Optional pre-fill: amount in source-token units (e.g. 0.05 SOL). Converted to BRL on open. */
  initialSourceAmount?: number;
  /** Optional pre-fill: BRL string (e.g. "100"). Takes precedence over initialSourceAmount. */
  initialBrlAmount?: string;
  /** When true: BRL amount + source selector are locked (Alfred flow). */
  readOnly?: boolean;
}

const SOURCE_OPTIONS: ZapSourceToken[] = ['SOL', 'USDC', 'USDT'];

function parseBrlInput(raw: string): number {
  let value = String(raw || '').replace(/R\$|BRL/gi, '').replace(/\s/g, '').replace(/[^0-9,.-]/g, '');
  if (!value) return 0;

  const lastComma = value.lastIndexOf(',');
  const lastDot = value.lastIndexOf('.');
  if (lastComma >= 0 && lastDot >= 0) {
    value = lastComma > lastDot ? value.replace(/\./g, '').replace(',', '.') : value.replace(/,/g, '');
  } else if (lastComma >= 0) {
    value = value.replace(/\./g, '').replace(',', '.');
  } else if (lastDot >= 0) {
    const parts = value.split('.');
    const last = parts[parts.length - 1];
    if (parts.length > 2 || last.length === 3) value = parts.join('');
  }

  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

function normalizeInitialBrl(raw?: string): string {
  const n = parseBrlInput(raw || '');
  return n > 0 ? Number(n.toFixed(2)).toString() : '';
}

export const LiquidityZapInDialog: React.FC<Props> = ({
  open, onClose, pool, onSuccess,
  onExecute,
  initialSource, initialSourceAmount, initialBrlAmount,
  readOnly = false,
}) => {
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
  // Liquidez clássica: nunca faz auto-reinveste. Auto-reinveste vive somente
  // na seção Farming (Cofres), evitando cards duplicados nas Posições.

  const usdBrlSafe = usdBrl ?? 5;

  // Detect if pool involves SOL on either leg
  const poolHasSol = useMemo(() => {
    if (!pool) return false;
    return pool.tokenA.symbol === 'SOL' || pool.tokenB.symbol === 'SOL';
  }, [pool]);

  // Reset on open
  useEffect(() => {
    if (open) {
      setBrlAmount('');
      setPreview(null);
      setAutoPickedSource(false);
      resetProgress();
      const normalizedInitialBrl = normalizeInitialBrl(initialBrlAmount);
      if (normalizedInitialBrl) {
        setBrlAmount(normalizedInitialBrl);
        setAutoPickedSource(true);
      }
      getSolUsdPrice().then((price) => {
        setSolUsd(price);
        // Apply Alfred pre-fills once SOL price is known (needed for SOL→BRL conv)
        if (!normalizedInitialBrl && initialSourceAmount && initialSourceAmount > 0) {
          const src = initialSource || 'SOL';
          let brl = 0;
          if (src === 'SOL' && price > 0) brl = initialSourceAmount * price * usdBrlSafe;
          else if (src === 'USDC' || src === 'USDT') brl = initialSourceAmount * usdBrlSafe;
          if (brl > 0) {
            setBrlAmount(brl.toFixed(2));
            setAutoPickedSource(true);
          }
        }
      }).catch(() => setSolUsd(0));
      // Source: explicit prefill > stable-stable preference > SOL
      if (initialSource) {
        setSource(initialSource);
        setAutoPickedSource(true);
      } else if (pool && !poolHasSol) {
        if (usdcBalance > 0) setSource('USDC');
        else if (usdtBalance > 0) setSource('USDT');
        else setSource('SOL');
      } else {
        setSource('SOL');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Auto-pick best source on first amount entry
  useEffect(() => {
    const amount = parseBrlInput(brlAmount);
    if (!autoPickedSource && amount > 0 && solUsd > 0) {
      const suggested = suggestSource(amount, usdBrlSafe, solUsd, poolHasSol);
      if (suggested) {
        setSource(suggested);
        setAutoPickedSource(true);
      }
    }
  }, [brlAmount, autoPickedSource, suggestSource, usdBrlSafe, solUsd, poolHasSol]);

  // Convert BRL → source token amount
  const sourceAmount = useMemo(() => {
    const brl = parseBrlInput(brlAmount);
    if (!brl || brl <= 0) return 0;
    const usd = brl / usdBrlSafe;
    if (source === 'USDC' || source === 'USDT') return usd;
    if (source === 'SOL' && solUsd > 0) return usd / solUsd;
    return 0;
  }, [brlAmount, source, usdBrlSafe, solUsd]);

  // Available balance for the selected source token (token units).
  // For SOL: subtract the FULL runtime reserve (rent + priority fee + cushion).
  // For stables: full balance (SOL is checked separately).
  const sourceBalance = useMemo(() => {
    if (source === 'SOL') return Math.max(0, solBalance - LIQUIDITY_SOL_TOTAL_RESERVE);
    if (source === 'USDC') return usdcBalance;
    return usdtBalance;
  }, [source, solBalance, usdcBalance, usdtBalance]);

  // BRL value of each token's NET available balance (after reserve for SOL).
  const balancesBrl = useMemo(() => ({
    SOL: Math.max(0, solBalance - LIQUIDITY_SOL_TOTAL_RESERVE) * solUsd * usdBrlSafe,
    USDC: usdcBalance * usdBrlSafe,
    USDT: usdtBalance * usdBrlSafe,
  }), [solBalance, usdcBalance, usdtBalance, solUsd, usdBrlSafe]);

  // ─── Distinguishing "no balance" from "no reserve for fees" ───
  const rawBalance =
    source === 'SOL' ? solBalance : source === 'USDC' ? usdcBalance : usdtBalance;
  const exceedsBalance = sourceAmount > rawBalance + 1e-9;

  // After spending the position amount in SOL (or 0 if paying with stables),
  // is there still ≥ FULL reserve free for fees/rent?
  const solUsedInPosition = source === 'SOL' ? sourceAmount : 0;
  const solAfterPosition = solBalance - solUsedInPosition;
  const solInsufficient = !exceedsBalance && solAfterPosition < LIQUIDITY_SOL_TOTAL_RESERVE - 1e-9;


  // Debounced preview fetch — gated on SOL sufficiency to avoid wasteful Jupiter calls
  useEffect(() => {
    if (!pool || !sourceAmount || sourceAmount <= 0 || exceedsBalance || solInsufficient) {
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
  }, [pool, source, sourceAmount, exceedsBalance, solInsufficient, buildPreview]);

  const handleConfirm = async () => {
    if (!pool || !preview) return;
    const previewErrors = preview.errors ?? [];
    if (previewErrors.length > 0) {
      toast.error(previewErrors[0] || 'Não foi possível cotar essa operação agora.');
      return;
    }
    if (exceedsBalance) {
      toast.error(`Saldo insuficiente. Você tem ${rawBalance.toFixed(source === 'SOL' ? 4 : 2)} ${source} disponível.`);
      return;
    }
    if (solInsufficient) {
      toast.error(`Reserve pelo menos ${LIQUIDITY_SOL_TOTAL_RESERVE.toFixed(2)} SOL livre para taxa de rede e aluguel da posição. Saldo atual: ${solBalance.toFixed(4)} SOL.`, { duration: 7000 });

      return;
    }
    // Both manual and Alfred (readOnly) paths run the same execute() so the
    // dialog stays open and shows the step-by-step progress; only closes after
    // the addLiquidity call succeeds.
    const ok = await execute({
      poolKey: pool.key as LiquidityPoolKey,
      pool: { tokenA: pool.tokenA, tokenB: pool.tokenB },
      source,
      sourceAmount,
      preview,
      // Liquidez clássica: sempre persiste como `liq-{poolKey}` com auto_compound=false.
      // (é o default do useMeteoraZapIn quando persistAs é omitido)
    });
    if (ok) {
      if (onExecute) {
        try { await onExecute(); } catch (_) {}
      }
      onSuccess();
      onClose();
    }
  };

  const fmtBrl = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const apy = pool && pool.estimatedApy > 0 ? pool.estimatedApy / 100 : 0.10;
  const brlNum = parseBrlInput(brlAmount) || 0;
  // Juros compostos diários (padrão Whaile mem://features/earn/yield-simulation-standard)
  const dailyRate = apy / 365;
  const gain1m = brlNum * (Math.pow(1 + dailyRate, 30) - 1);
  const gain6m = brlNum * (Math.pow(1 + dailyRate, 182) - 1);
  const gain1y = brlNum * (Math.pow(1 + dailyRate, 365) - 1);

  // Custo fixo estimado em BRL (aluguel da posição + taxas de rede), calculado
  // em tempo real a partir do preço do SOL. Independe do valor investido.
  const fixedCostBrl = LIQUIDITY_FIXED_COST_SOL_ESTIMATE * solUsd * usdBrlSafe;
  const belowHardMin = brlNum > 0 && brlNum < LIQUIDITY_MIN_HARD_BRL;
  const belowRecommended = brlNum >= LIQUIDITY_MIN_HARD_BRL && brlNum < LIQUIDITY_MIN_RECOMMENDED_BRL;
  const previewErrors = preview?.errors ?? [];
  const hasPreviewErrors = previewErrors.length > 0;

  const stepLabel = (s: typeof progress[number]) => {
    if (s.step === 'swap-a') return `Convertendo para ${pool?.tokenA.displayName}`;
    if (s.step === 'swap-b') return `Convertendo para ${pool?.tokenB.displayName}`;
    return 'Depositando na liquidez';
  };

  const sourceFeeNotice = source === 'SOL'
    ? `Reservaremos ~${LIQUIDITY_SOL_TOTAL_RESERVE.toFixed(2)} SOL para taxa de rede e aluguel da posição.`
    : `Você precisa ter ao menos ${LIQUIDITY_SOL_TOTAL_RESERVE.toFixed(2)} SOL na carteira para a taxa de rede e aluguel da posição.`;


  return (
    <Dialog open={open} onOpenChange={(v) => { if (!isExecuting) !v && onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {readOnly ? 'Confirmar depósito em ' : 'Depositar em '}{pool?.tokenA.displayName}/{pool?.tokenB.displayName}
          </DialogTitle>
          <DialogDescription>
            {readOnly
              ? 'O Alfred já preparou os valores abaixo. Revise e confirme.'
              : 'Informe quanto quer investir em reais. O sistema cuida do resto.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Balance/buffer banners — distinct messages */}
          {exceedsBalance && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
              <div className="text-xs text-foreground space-y-1">
                <p className="font-semibold">Saldo insuficiente</p>
                <p className="text-muted-foreground">
                  Você tem {rawBalance.toFixed(source === 'SOL' ? 4 : 2)} {source} disponível.
                </p>
              </div>
            </div>
          )}
          {!exceedsBalance && solInsufficient && (
            <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-warning mt-0.5 flex-shrink-0" />
              <div className="text-xs text-foreground space-y-1">
                <p className="font-semibold">Reserve SOL para taxas de rede</p>
                <p className="text-muted-foreground">
                  Mantenha pelo menos {LIQUIDITY_SOL_TOTAL_RESERVE.toFixed(2)} SOL livre na carteira para cobrir taxas e rent. Saldo atual: {solBalance.toFixed(4)} SOL.
                </p>
              </div>
            </div>
          )}

          {/* BRL input */}
          <div>
            <Label>{readOnly ? 'Valor a investir (definido pelo Alfred)' : 'Quanto quer investir? (em R$)'}</Label>
            <div className="relative mt-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">R$</span>
              <Input
                type="number"
                placeholder="100,00"
                value={brlAmount}
                onChange={(e) => setBrlAmount(e.target.value)}
                disabled={isExecuting || readOnly}
                readOnly={readOnly}
                className="pl-9 text-lg"
              />
            </div>
            {belowHardMin && (
              <p className="text-xs text-destructive mt-1">
                Valor muito baixo. Adicionar liquidez tem um custo fixo de rede de aproximadamente{' '}
                {fixedCostBrl > 0 ? `${fmtBrl(fixedCostBrl)} ` : '~R$ 70 '}
                (aluguel da posição + taxas), independente do valor investido — com menos de{' '}
                {fmtBrl(LIQUIDITY_MIN_HARD_BRL)} boa parte do seu depósito viraria taxa. Mínimo: {fmtBrl(LIQUIDITY_MIN_HARD_BRL)}.
              </p>
            )}
            {belowRecommended && (
              <p className="text-xs text-warning mt-1">
                Nesse valor os custos fixos da rede (~{fixedCostBrl > 0 ? fmtBrl(fixedCostBrl) : 'R$ 70'}) representam uma fatia grande do seu depósito.
                Recomendamos {fmtBrl(LIQUIDITY_MIN_RECOMMENDED_BRL)} ou mais pra fazer o investimento render melhor.
              </p>
            )}
            {!belowHardMin && !belowRecommended && brlNum === 0 && (
              <p className="text-[11px] text-muted-foreground mt-1">
                Custo fixo da rede: ~{fixedCostBrl > 0 ? fmtBrl(fixedCostBrl) : 'R$ 70'} (aluguel da posição + taxas), independente do valor investido.
                Por isso o mínimo é {fmtBrl(LIQUIDITY_MIN_HARD_BRL)} e recomendamos {fmtBrl(LIQUIDITY_MIN_RECOMMENDED_BRL)}+.
              </p>
            )}
          </div>

          {/* Source selector — inline buttons (no portal) */}
          <div>
            <Label className="mb-1 block">{readOnly ? 'Pagando com (definido pelo Alfred)' : 'Pagar com'}</Label>
            <div className="grid grid-cols-3 gap-2">
              {SOURCE_OPTIONS.map(opt => {
                const isActive = source === opt;
                const lockedOut = readOnly && !isActive;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={isExecuting || readOnly}
                    onClick={() => { if (!readOnly) setSource(opt); }}
                    className={cn(
                      'rounded-md border px-2 py-2 text-center transition-colors',
                      'disabled:cursor-not-allowed',
                      lockedOut && 'opacity-40',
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
                Equivale a ~{sourceAmount.toFixed(source === 'SOL' ? 4 : 2)} {source}. {sourceFeeNotice}
              </p>
            )}
            {source === 'SOL' && solBalance > 0 && (() => {
              const availableBrl = Math.max(0, solBalance - LIQUIDITY_SOL_TOTAL_RESERVE) * solUsd * usdBrlSafe;
              if (availableBrl < LIQUIDITY_MIN_HARD_BRL) {
                return (
                  <p className="text-[11px] text-destructive mt-1">
                    Seu saldo em SOL não cobre o mínimo pra abrir uma posição de liquidez ({fmtBrl(LIQUIDITY_MIN_HARD_BRL)} + reserva de rede). Você tem {solBalance.toFixed(4)} SOL (~{fmtBrl(solBalance * solUsd * usdBrlSafe)}).
                  </p>
                );
              }
              return (
                <p className="text-[11px] text-muted-foreground mt-1">
                  Disponível para depositar em SOL: até ~{fmtBrl(availableBrl)} (deixamos {LIQUIDITY_SOL_TOTAL_RESERVE.toFixed(2)} SOL de reserva pra taxas).
                </p>
              );
            })()}
            {source === 'SOL' && solUsd === 0 && (
              <p className="text-xs text-warning mt-1 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> Carregando preço do SOL...
              </p>
            )}
            {exceedsBalance && (
              <p className="text-xs text-destructive mt-1">
                Saldo insuficiente. Você tem {rawBalance.toFixed(source === 'SOL' ? 4 : 2)} {source} disponível.
              </p>
            )}
          </div>

          {/* Preview card */}
          {brlNum > 0 && !belowHardMin && !exceedsBalance && !solInsufficient && (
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

          {/* Yield simulation */}
          {brlNum > 0 && !belowHardMin && (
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
                hasPreviewErrors ||
                belowHardMin ||
                exceedsBalance ||
                solInsufficient ||
                (source === 'SOL' && solUsd === 0)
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
