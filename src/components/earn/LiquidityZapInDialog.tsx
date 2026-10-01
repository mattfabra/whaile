/**
 * LiquidityZapInDialog
 *
 * Single-input (BRL) deposit experience for a Meteora DLMM pair. The user
 * picks a source token (SOL/USDC/USDT) and a Real amount; the system handles
 * the two Jupiter swaps and the addLiquidity call internally.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle2, Loader2, AlertTriangle, ArrowRight, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

import { useMeteoraZapIn } from '@/hooks/useMeteoraZapIn';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { LiquidityPoolKey, LiquidityPoolInfo } from '@/services/solana/meteoraLiquidity';
import {
  LIQUIDITY_SOL_TOTAL_RESERVE,
  LIQUIDITY_MIN_HARD_BRL,
  LIQUIDITY_MIN_RECOMMENDED_BRL,
  LIQUIDITY_RENT_DEPOSIT_SOL,
  LIQUIDITY_NETWORK_FEE_SOL,
  LIQUIDITY_SWAP_SPREAD_PCT,
  validateZapInBalance,
  getAllowedSources,
  LIQUIDITY_RANGE_EXTRA_RENT_SOL,
  type LiquidityRangeWidth,
} from '@/services/solana/liquidityRules';


import { ZapInPreview, ZapSourceToken } from '@/services/solana/meteoraZapIn';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onClose: () => void;
  pool: LiquidityPoolInfo | null;
  onSuccess: () => void;
  /** Optional external executor used by Whaile so the wrapper can close globally after signing. */
  onExecute?: (txSignature: string) => Promise<void>;
  /** Optional pre-fill: source token (used when opened from Whaile) */
  initialSource?: ZapSourceToken;
  /** Optional pre-fill: amount in source-token units (e.g. 0.05 SOL). Converted to BRL on open. */
  initialSourceAmount?: number;
  /** Optional pre-fill: BRL string (e.g. "100"). Takes precedence over initialSourceAmount. */
  initialBrlAmount?: string;
  /** When true: BRL amount + source selector are locked (Whaile flow). */
  readOnly?: boolean;
  /** Faixa inicial sugerida (ex.: 'larga' ao recentralizar uma posição fora da faixa). */
  initialRangeWidth?: LiquidityRangeWidth;
}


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
  initialRangeWidth,
}) => {
  const {
    isPreviewing, isExecuting, progress,
    solBalance, usdcBalance, usdtBalance,
    buildPreview, execute, suggestSource, getSolUsdPrice, resetProgress,
  } = useMeteoraZapIn();
  const { rate: usdBrl } = useUsdBrlRate();

  const [brlAmount, setBrlAmount] = useState('');
  const [source, setSource] = useState<ZapSourceToken>('SOL');
  const [rangeWidth, setRangeWidth] = useState<LiquidityRangeWidth>('padrao');
  const [solUsd, setSolUsd] = useState<number>(0);
  const [preview, setPreview] = useState<ZapInPreview | null>(null);
  const [autoPickedSource, setAutoPickedSource] = useState(false);
  const latestSignatureRef = useRef('');
  // Liquidez clássica: nunca faz auto-reinveste. Auto-reinveste vive somente
  // na seção Farming (Cofres), evitando cards duplicados nas Posições.

  const usdBrlSafe = usdBrl ?? 0;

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
      setRangeWidth(initialRangeWidth ?? 'padrao');
      setAutoPickedSource(false);
      resetProgress();
      const normalizedInitialBrl = normalizeInitialBrl(initialBrlAmount);
      if (normalizedInitialBrl) {
        setBrlAmount(normalizedInitialBrl);
        setAutoPickedSource(true);
      }
      getSolUsdPrice().then((price) => {
        setSolUsd(price);
        // Apply Whaile pre-fills once SOL price is known (needed for SOLBRL conv)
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
      // Source: explicit prefill > stable-stable preference > SOL,
      // sempre limitado às moedas aceitas pelo par.
      const allowed = getAllowedSources(pool?.key);
      const pick = (s: ZapSourceToken) => (allowed.includes(s) ? s : allowed[0]);
      if (initialSource) {
        setSource(pick(initialSource));
        setAutoPickedSource(true);
      } else if (pool && !poolHasSol) {
        if (usdcBalance > 0) setSource(pick('USDC'));
        else if (usdtBalance > 0) setSource(pick('USDT'));
        else setSource(pick('SOL'));
      } else {
        setSource(pick('SOL'));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const allowedSources = useMemo(() => getAllowedSources(pool?.key), [pool?.key]);

  // Auto-pick best source on first amount entry
  useEffect(() => {
    const amount = parseBrlInput(brlAmount);
    if (!autoPickedSource && amount > 0 && solUsd > 0) {
      const suggested = suggestSource(amount, usdBrlSafe, solUsd, poolHasSol);
      if (suggested && allowedSources.includes(suggested)) {
        setSource(suggested);
        setAutoPickedSource(true);
      }
    }
  }, [brlAmount, autoPickedSource, suggestSource, usdBrlSafe, solUsd, poolHasSol, allowedSources]);

  // Se o par não aceita a moeda atual, cai para a primeira permitida.
  useEffect(() => {
    if (!allowedSources.includes(source)) setSource(allowedSources[0]);
  }, [allowedSources, source]);

  // Convert the user's total budget from BRL to source-token units.
  const requestedSourceAmount = useMemo(() => {
    const brl = parseBrlInput(brlAmount);
    if (!brl || brl <= 0) return 0;
    const usd = brl / usdBrlSafe;
    if (usdBrlSafe <= 0) return 0;
    if (source === 'USDC' || source === 'USDT') return usd;
    if (source === 'SOL' && solUsd > 0) return usd / solUsd;
    return 0;
  }, [brlAmount, source, usdBrlSafe, solUsd]);

  // When paying with SOL, the amount typed is the total committed budget.
  // If that budget reaches the wallet balance, keep the operational reserve
  // inside it instead of asking the user to hold extra SOL on top.
  const sourceAmount = useMemo(() => {
    if (source !== 'SOL' || requestedSourceAmount <= 0 || requestedSourceAmount > solBalance) {
      return requestedSourceAmount;
    }
    return Math.min(
      requestedSourceAmount,
      Math.max(0, solBalance - LIQUIDITY_SOL_TOTAL_RESERVE),
    );
  }, [source, requestedSourceAmount, solBalance]);

  // Valor que REALMENTE entra na posição (em R$), após a reserva de rede.
  // É o número que aparece no aviso e o que é gravado como "Investido".
  const effectiveBrl = useMemo(() => {
    if (sourceAmount <= 0) return 0;
    if (source === 'SOL') return sourceAmount * solUsd * usdBrlSafe;
    return sourceAmount * usdBrlSafe;
  }, [sourceAmount, source, solUsd, usdBrlSafe]);
  // mantido apenas para depuração
  const wasClampedByReserve =
    source === "SOL" && requestedSourceAmount > 0 && sourceAmount < requestedSourceAmount - 1e-9;
  void wasClampedByReserve;


  // Available balance for the selected source token (token units).
  // For SOL: subtract the FULL runtime reserve (rent + priority fee + cushion).
  // For stables: full balance (SOL is checked separately).
  const sourceBalance = useMemo(() => {
    if (source === 'SOL') return Math.max(0, solBalance - LIQUIDITY_SOL_TOTAL_RESERVE);
    if (source === 'USDC') return usdcBalance;
    return usdtBalance;
  }, [source, solBalance, usdcBalance, usdtBalance]);

  // Total balance in BRL. The SOL operational reserve is accounted for inside
  // the user's budget when necessary; it must not make the displayed balance
  // look smaller than the wallet balance.
  const balancesBrl = useMemo(() => ({
    SOL: solBalance * solUsd * usdBrlSafe,
    USDC: usdcBalance * usdBrlSafe,
    USDT: usdtBalance * usdBrlSafe,
  }), [solBalance, usdcBalance, usdtBalance, solUsd, usdBrlSafe]);

  // Caução (rent) devolvida ao encerrar a posição vs. custo realmente gasto.
  const rentDepositBrl = useMemo(() => LIQUIDITY_RENT_DEPOSIT_SOL * solUsd * usdBrlSafe, [solUsd, usdBrlSafe]);
  const networkFeeBrl = useMemo(() => LIQUIDITY_NETWORK_FEE_SOL * solUsd * usdBrlSafe, [solUsd, usdBrlSafe]);
  void rentDepositBrl; void networkFeeBrl;


  // Uma única regra alimenta o botão, a prévia e a execução. Isso evita o
  // modal aprovar um valor que o runtime rejeita (ou bloquear um valor válido).
  const balanceValidation = useMemo(
    () => validateZapInBalance(source, sourceAmount, solBalance, usdcBalance, usdtBalance, poolHasSol),
    [source, sourceAmount, solBalance, usdcBalance, usdtBalance, poolHasSol],
  );
  const selectedBalance = source === 'SOL' ? solBalance : source === 'USDC' ? usdcBalance : usdtBalance;
  const exceedsWalletBalance = requestedSourceAmount > selectedBalance;
  // Durante a execução o saldo naturalmente cai (o primeiro swap já gastou SOL).
  // Nesse momento o aviso de saldo só assusta — a operação já está em andamento.
  const balanceBlocked =
    requestedSourceAmount > 0 && (exceedsWalletBalance || !balanceValidation.ok) && !isExecuting && progress.length === 0;
  const balanceMessage = `Disponível para investir com ${source}: ${balancesBrl[source].toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.`;


  // Cotação do SOL é obrigatória para converter reais em SOL. Se a primeira
  // busca falhar, tenta de novo — senão o botão ficaria travado para sempre.
  useEffect(() => {
    if (!open || solUsd > 0) return;
    let alive = true;
    const handle = setInterval(() => {
      getSolUsdPrice()
        .then((price) => { if (alive && price > 0) setSolUsd(price); })
        .catch(() => {});
    }, 4000);
    return () => { alive = false; clearInterval(handle); };
  }, [open, solUsd, getSolUsdPrice]);

  // Debounced preview fetch — gated on SOL sufficiency to avoid wasteful Jupiter calls
  useEffect(() => {
    if (!pool || !sourceAmount || sourceAmount <= 0 || balanceBlocked) {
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
  }, [pool, source, sourceAmount, balanceBlocked, buildPreview]);

  const handleConfirm = async () => {
    if (!pool || !preview) return;
    const previewErrors = preview.errors ?? [];
    if (previewErrors.length > 0) {
      toast.error(previewErrors[0] || 'Não foi possível cotar essa operação agora.');
      return;
    }
    if (!balanceValidation.ok) {
      toast.error(balanceMessage, { duration: 7000 });
      return;
    }
    // Both manual and Whaile (readOnly) paths run the same execute() so the
    // dialog stays open and shows the step-by-step progress; only closes after
    // the addLiquidity call succeeds.
    const ok = await execute({
      poolKey: pool.key as LiquidityPoolKey,
      pool: { tokenA: pool.tokenA, tokenB: pool.tokenB },
      source,
      sourceAmount,
      preview,
      // "Investido" = valor total comprometido pelo usuário (inclui a reserva
      // de rede/aluguel quando paga com SOL). Vale para todos os pares.
      amountBrl: parseBrlInput(brlAmount) || effectiveBrl,
      rangeWidth,
      onSignatureSent: (signature) => { latestSignatureRef.current = signature; },
      // Liquidez clássica: sempre persiste como `liq-{poolKey}` com auto_compound=false.
      // (é o default do useMeteoraZapIn quando persistAs é omitido)
    });
    if (ok) {
      if (onExecute) {
          try { await onExecute(latestSignatureRef.current); } catch (_) {}
      }
      onSuccess();
      onClose();
    }
  };

  const fmtBrl = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // Número principal = mediana das janelas recentes; simulação usa o piso da
  // faixa para não prometer mais do que a pool costuma entregar.
  const apyMedian = pool && pool.estimatedApy > 0 ? pool.estimatedApy : 0;
  const apyLow = pool?.apyLow && pool.apyLow > 0 ? pool.apyLow : apyMedian;
  const apyHigh = pool?.apyHigh && pool.apyHigh > 0 ? pool.apyHigh : apyMedian;
  // Sem dado real de rendimento não inventamos número: a simulação some.
  const hasApyData = apyLow > 0;
  const apy = apyLow / 100;
  const brlNum = parseBrlInput(brlAmount) || 0;
  // Juros compostos diários (padrão Whaile mem://features/earn/yield-simulation-standard)
  const dailyRate = apy / 365;
  const gain1m = brlNum * (Math.pow(1 + dailyRate, 30) - 1);
  const gain6m = brlNum * (Math.pow(1 + dailyRate, 182) - 1);
  const gain1y = brlNum * (Math.pow(1 + dailyRate, 365) - 1);

  const belowHardMin = brlNum > 0 && brlNum < LIQUIDITY_MIN_HARD_BRL;
  const belowRecommended = brlNum >= LIQUIDITY_MIN_HARD_BRL && brlNum < LIQUIDITY_MIN_RECOMMENDED_BRL;
  const previewErrors = preview?.errors ?? [];
  const hasPreviewErrors = previewErrors.length > 0;

  // Motivo pelo qual o botão está travado — sempre visível para o usuário.
  const blockReason = (() => {
    if (isExecuting) return null;
    if (brlNum <= 0) return 'Informe quanto quer investir.';
    if (belowHardMin) return `O valor mínimo para liquidez é ${fmtBrl(LIQUIDITY_MIN_HARD_BRL)}.`;
    if (!usdBrl) return 'Buscando a cotação do dólar...';
    if (source === 'SOL' && solUsd === 0) return 'Buscando a cotação do SOL...';
    if (effectiveBrl > 0 && effectiveBrl < LIQUIDITY_MIN_HARD_BRL)
      return `Depois da reserva de rede sobrariam ${fmtBrl(effectiveBrl)}, abaixo do mínimo de ${fmtBrl(LIQUIDITY_MIN_HARD_BRL)}.`;
    if (!balanceValidation.ok) return balanceMessage;

    if (hasPreviewErrors) return previewErrors[0];
    if (isPreviewing || !preview) return 'Calculando a operação...';
    return null;
  })();


  const stepLabel = (s: typeof progress[number]) => {
    if (s.step === 'swap-a') return `Convertendo para ${pool?.tokenA.displayName}`;
    if (s.step === 'swap-b') return `Convertendo para ${pool?.tokenB.displayName}`;
    return 'Depositando na liquidez';
  };




  return (
    <Dialog open={open} onOpenChange={(v) => { if (!isExecuting) !v && onClose(); }}>
      <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain">
        <DialogHeader>
          <DialogTitle>
            {readOnly ? 'Confirmar depósito em ' : 'Depositar em '}{pool?.tokenA.displayName}/{pool?.tokenB.displayName}
          </DialogTitle>
          <DialogDescription>
            {readOnly
              ? 'A Whaile já preparou os valores abaixo. Revise e confirme.'
              : 'Informe quanto quer investir em reais. O sistema cuida do resto.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* BRL input */}
          <div>
            <Label>{readOnly ? 'Valor a investir (definido pela Whaile)' : 'Quanto quer investir? (em R$)'}</Label>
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
          </div>

          {/* Faixa de valores */}
          <p className="text-xs text-muted-foreground">
            Mínimo {fmtBrl(LIQUIDITY_MIN_HARD_BRL)}. Recomendado a partir de {fmtBrl(LIQUIDITY_MIN_RECOMMENDED_BRL)}.
          </p>



          {/* Faixa de preço da posição */}
          <div>
            <Label className="mb-1 block">Faixa de preço</Label>
            <div className="grid grid-cols-2 gap-2">
              {([
                { key: 'padrao' as const, title: 'Padrão', sub: 'Rende mais por real' },
                { key: 'larga' as const, title: 'Larga', sub: 'Sai menos da faixa' },
              ]).map(opt => {
                const isActive = rangeWidth === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={isExecuting}
                    onClick={() => setRangeWidth(opt.key)}
                    className={cn(
                      'rounded-md border px-2 py-2 text-left transition-colors disabled:cursor-not-allowed',
                      isActive ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground',
                    )}
                  >
                    <span className="block text-sm font-medium">{opt.title}</span>
                    <span className="block text-[11px]">{opt.sub}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {rangeWidth === 'padrao'
                ? 'A posição fica concentrada perto do preço atual: ganha mais taxa por real investido, mas sai da faixa (e para de render) com mais facilidade.'
                : `Espalha o dinheiro por uma faixa de preço bem maior: reduz muito a chance de sair da faixa, em troca de ganhar menos taxa por real investido. Bloqueia cerca de ${LIQUIDITY_RANGE_EXTRA_RENT_SOL.larga.toFixed(2)} SOL a mais de caução, devolvida no resgate.`}
            </p>
          </div>

          {/* Source selector, inline buttons (no portal) */}
          <div>
            <Label className="mb-1 block">{readOnly ? 'Pagando com (definido pela Whaile)' : 'Pagar com'}</Label>
            <div className={cn('grid gap-2', allowedSources.length === 1 ? 'grid-cols-1' : allowedSources.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
              {allowedSources.map(opt => {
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
                    <div className="text-[10px] text-muted-foreground mt-0.5" title="Saldo disponível para investir">
                      {fmtBrl(balancesBrl[opt])}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Este par aceita apenas {allowedSources.join(', ')} como moeda de entrada.
            </p>
            {requestedSourceAmount > 0 && (
              <p className="text-xs text-muted-foreground mt-2">
                Equivale a ~{requestedSourceAmount.toFixed(source === 'SOL' ? 4 : 2)} {source}
              </p>
            )}

            {source === 'SOL' && solUsd === 0 && (
              <p className="text-xs text-warning mt-1 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> Carregando preço do SOL...
              </p>
            )}
          </div>



          {/* Preview card */}
          {brlNum > 0 && !belowHardMin && !balanceBlocked && (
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
                <span className="text-muted-foreground">Rendimento recente</span>
                <span className="text-right">
                  {apyMedian > 0 ? `~${apyMedian.toFixed(1)}% ao ano` : 'Sem dados recentes'}
                </span>
              </div>
              {apyHigh > apyLow && (
                <p className="text-xs text-muted-foreground -mt-1">
                  Variou entre {apyLow.toFixed(1)}% e {apyHigh.toFixed(1)}% ao ano nos últimos dias.
                </p>
              )}
              {hasApyData ? (
                <>
                  <div className="border-t border-border pt-2 space-y-1">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Ganho estimado (cenário conservador):</p>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Em 1 mês</span>
                      <span className="text-success font-medium">+{fmtBrl(gain1m)} estimado</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Em 6 meses</span>
                      <span className="text-success font-medium">+{fmtBrl(gain6m)} estimado</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Em 1 ano</span>
                      <span className="text-success font-medium">+{fmtBrl(gain1y)} estimado</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Rendimento passado não garante rendimento futuro. Taxa Whaile de 5% sobre o rendimento é descontada no resgate.
                  </p>
                </>
              ) : (
                <p className="text-xs text-muted-foreground border-t border-border pt-2">
                  Este par teve pouca negociação nos últimos dias, então não dá para projetar ganho com honestidade. O rendimento vem das taxas de quem negocia no par.
                </p>
              )}

            </div>
          )}





          {/* Execution progress */}
          {progress.length > 0 && (
            <div className="rounded-lg border border-border p-3 space-y-2 text-sm">
              <p className="text-xs font-medium text-muted-foreground">Andamento da operação</p>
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
                Você precisará confirmar {progress.length} transações na sua carteira.
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-2 pt-1">
            {blockReason && (
              <p className="text-xs text-muted-foreground text-center">{blockReason}</p>
            )}
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose} disabled={isExecuting} className="flex-1">
                Cancelar
              </Button>
              <Button
                className="flex-1"
                onClick={handleConfirm}
                disabled={isExecuting || blockReason !== null}
              >
                {isExecuting ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processando...</>
                ) : (
                  'Confirmar depósito'
                )}
              </Button>
            </div>
          </div>

        </div>
      </DialogContent>
    </Dialog>
  );
};
