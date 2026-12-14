/**
 * KaminoBorrowTab — Pegar Emprestado (Whaile pattern).
 *
 * Fluxo em 3 etapas, no padrão visual da Whaile, com proteções para
 * usuários iniciantes:
 *   1. Escolher colateral (SOL ou USDC já depositado em "Emprestar")
 *   2. Definir valor a pegar emprestado (USDC ou USDT) — cap UX = LTV 50%
 *   3. Confirmar com modal de risco + preço de liquidação em BRL
 *
 * Posições ativas aparecem no topo (padrão Renda Real / Liquidez), com
 * health factor em tempo real e ações Pagar (parcial / total) e
 * Adicionar Garantia.
 */
import { useState, useMemo, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/responsive-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, AlertTriangle, ShieldCheck, ShieldAlert, Shield, Info } from 'lucide-react';
import { toast } from 'sonner';
import { PublicKey } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { useKaminoBorrowPositions, type LiquidationRisk } from '@/hooks/lending/useKaminoBorrowPositions';
import {
  KAMINO_TOKENS, COLLATERAL_TOKENS, BORROWABLE_TOKENS,
  fetchTokenPrices, fetchKaminoReserves,
  buildKaminoCollateralDepositTx, buildKaminoBorrowTx, buildKaminoRepayTx,
  sendKaminoLendingTransaction,
  type KaminoReserveInfo,
} from '@/services/solana/kaminoLendingService';
import { calculateBorrowFee, sendWhaileFeeSOL, saveFeeToDB } from '@/services/solana/whaileFeeService';
import { emitOperationReceipt } from "@/utils/operationReceipt";
import { useLanguage } from '@/contexts/LanguageContext';
import { fillMessage, intlLocale, type MessageKey } from '@/lib/i18n/messages';

const MAX_LTV_UX = 0.50; // Whaile UX cap, máximo 50% do colateral

const RISK_META: Record<LiquidationRisk, { labelKey: MessageKey; color: string; icon: typeof Shield }> = {
  none:   { labelKey: 'borrow.risk.none',  color: 'text-muted-foreground',                icon: Shield },
  safe:   { labelKey: 'borrow.risk.safe',  color: 'text-success',                       icon: ShieldCheck },
  warn:   { labelKey: 'borrow.risk.warn',  color: 'text-warning',                      icon: ShieldAlert },
  danger: { labelKey: 'borrow.risk.danger', color: 'text-destructive',                     icon: AlertTriangle },
};

function formatBrl(v: number, locale: string) {
  return v.toLocaleString(locale, { style: 'currency', currency: 'BRL' });
}
function formatUsd(v: number, locale: string) {
  return v.toLocaleString(locale, { style: 'currency', currency: 'USD' });
}

export function KaminoBorrowTab() {
  const { locale, t } = useLanguage();
  const numberLocale = intlLocale(locale);
  const { address, isConnected } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign();
  const { rate: usdBrlRate } = useUsdBrlRate();
  const brl = usdBrlRate || 5.5;

  const { snapshot, refresh } = useKaminoBorrowPositions(address);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [reserves, setReserves] = useState<KaminoReserveInfo[]>([]);

  // Borrow wizard state
  const [openWizard, setOpenWizard] = useState(false);
  const [collateralToken, setCollateralToken] = useState<string>('SOL');
  const [collateralAmount, setCollateralAmount] = useState<string>('');
  const [borrowToken, setBorrowToken] = useState<string>('USDC');
  const [borrowPct, setBorrowPct] = useState<number>(25); // % do LTV máx Whaile
  const [acknowledgedRisk, setAcknowledgedRisk] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Repay state
  const [repayToken, setRepayToken] = useState<string | null>(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [repaying, setRepaying] = useState(false);

  // Add collateral state
  const [addCollatToken, setAddCollatToken] = useState<string | null>(null);
  const [addCollatAmount, setAddCollatAmount] = useState('');
  const [addingCollat, setAddingCollat] = useState(false);

  useEffect(() => {
    (async () => {
      const [p, r] = await Promise.all([fetchTokenPrices(), fetchKaminoReserves()]);
      setPrices(p);
      setReserves(r);
    })();
  }, []);

  // Whaile pode abrir o wizard pré-preenchido — risco continua obrigatório.
  useEffect(() => {
    const h = (e: any) => {
      const d = e?.detail || {};
      if (d.collateralToken && COLLATERAL_TOKENS.includes(String(d.collateralToken))) {
        setCollateralToken(String(d.collateralToken));
      }
      if (d.borrowToken && BORROWABLE_TOKENS.includes(String(d.borrowToken))) {
        setBorrowToken(String(d.borrowToken));
      }
      if (d.collateralAmount && Number(d.collateralAmount) > 0) {
        setCollateralAmount(String(d.collateralAmount));
      }
      setAcknowledgedRisk(false);
      setOpenWizard(true);
    };
    window.addEventListener('alfred-open-borrow', h as EventListener);
    return () => window.removeEventListener('alfred-open-borrow', h as EventListener);
  }, []);


  const riskMeta = RISK_META[snapshot.liquidationRisk];
  const RiskIcon = riskMeta.icon;

  // Wizard calculations
  const collateralUsd = useMemo(() => {
    const amt = parseFloat(collateralAmount) || 0;
    return amt * (prices[collateralToken] || 0);
  }, [collateralAmount, collateralToken, prices]);

  const maxBorrowUsd = collateralUsd * MAX_LTV_UX;
  const targetBorrowUsd = maxBorrowUsd * (borrowPct / 100);
  const targetBorrowAmount = (prices[borrowToken] || 1) > 0
    ? targetBorrowUsd / (prices[borrowToken] || 1)
    : 0;

  // Liquidation simulation: at what collateral price would HF drop to 1?
  // Hypothetical post-op: collateralValueUsd = collateralUsd + existing;
  // borrowedValueUsd = targetBorrowUsd + existing.
  const hypoCollatUsd = snapshot.collateralValueUsd + collateralUsd;
  const hypoBorrowedUsd = snapshot.borrowedValueUsd + targetBorrowUsd;
  // approximate weighted liq ltv after add: assume new collateral uses its own liqLtv
  const newColLiq = collateralToken === 'SOL' ? 0.75 : collateralToken === 'USDC' ? 0.88 : 0.85;
  const weightedLiqNum =
    snapshot.collateralValueUsd * snapshot.weightedLiqLtv + collateralUsd * newColLiq;
  const hypoLiqLtv = hypoCollatUsd > 0 ? weightedLiqNum / hypoCollatUsd : 0;
  const hypoHealthFactor = hypoBorrowedUsd > 0
    ? (hypoCollatUsd * hypoLiqLtv) / hypoBorrowedUsd
    : null;

  // Price at which SOL would liquidate (only meaningful when SOL is colateral)
  const liquidationPriceUsd = useMemo(() => {
    if (collateralToken !== 'SOL') return null;
    const amt = parseFloat(collateralAmount) || 0;
    if (amt <= 0 || hypoBorrowedUsd <= 0) return null;
    // hypoBorrowedUsd = amt * priceLiq * newColLiq  (ignoring existing collateral, conservative)
    return hypoBorrowedUsd / (amt * newColLiq);
  }, [collateralToken, collateralAmount, hypoBorrowedUsd, newColLiq]);

  const borrowFeeUsd = targetBorrowUsd > 0
    ? calculateBorrowFee(targetBorrowUsd)
    : 0;

  const canSubmitBorrow = !!address && collateralUsd > 0 && targetBorrowAmount > 0 && acknowledgedRisk;

  async function executeBorrow() {
    if (!address || !canSubmitBorrow) return;
    setSubmitting(true);
    try {
      // Step 1: deposit collateral
      const collatTx = await buildKaminoCollateralDepositTx(
        new PublicKey(address), collateralToken, parseFloat(collateralAmount),
      );
      const signedCollat = await signVersionedTx(collatTx, address);
      const collatResult = await sendKaminoLendingTransaction(signedCollat);
      if (!collatResult.success) throw new Error(collatResult.error || t('borrow.depositCollateralFail'));

      // Step 2: borrow
      const borrowTx = await buildKaminoBorrowTx(
        new PublicKey(address), borrowToken, targetBorrowAmount,
      );
      const signedBorrow = await signVersionedTx(borrowTx, address);
      const borrowResult = await sendKaminoLendingTransaction(signedBorrow);
      if (!borrowResult.success) throw new Error(borrowResult.error || t('borrow.borrowFail'));

      // Step 3: Whaile fee (best-effort)
      if (borrowFeeUsd > 0) {
        try {
          const feeSol = borrowFeeUsd / (prices.SOL || 150);
          const feeRes = await sendWhaileFeeSOL(address, feeSol, (tx) => signVersionedTx(tx, address));
          await saveFeeToDB(address, 'borrow', borrowFeeUsd, borrowToken, borrowFeeUsd * brl, feeRes.txHash);
        } catch (e) {
          console.warn('[WhaileFee] borrow fee failed:', e);
        }
      }

      emitOperationReceipt({ kind: 'pegar_emprestado', received: `${targetBorrowAmount} ${borrowToken}`, detail: fillMessage(t('borrow.receiptCollateral'), collateralAmount, collateralToken), txSignature: borrowResult.txSignature });
      setOpenWizard(false);
      setCollateralAmount('');
      setBorrowPct(25);
      setAcknowledgedRisk(false);
      window.dispatchEvent(new CustomEvent('portfolio-updated'));
      refresh();
    } catch (e: any) {
      toast.error(e.message || t('borrow.execError'));
    } finally {
      setSubmitting(false);
    }
  }

  async function executeRepay(payAll: boolean) {
    if (!address || !repayToken) return;
    const numeric = parseFloat(repayAmount);
    // Detecta intenção de pagar tudo mesmo no botão "Pagar valor": se o valor
    // digitado é >=99.5% da dívida, usa 'all' para zerar a poeira de juros.
    const debt = snapshot.borrows.find((b) => b.token === repayToken)?.amount || 0;
    const isAllIntent = payAll || (debt > 0 && !isNaN(numeric) && numeric >= debt * 0.995);
    const amount = isAllIntent ? ('all' as const) : numeric;
    if (!isAllIntent && (isNaN(amount as number) || (amount as number) <= 0)) {
      toast.error(t('toast.invalidAmount')); return;
    }
    setRepaying(true);
    try {
      const tx = await buildKaminoRepayTx(new PublicKey(address), repayToken, amount);
      const signed = await signVersionedTx(tx, address);
      const result = await sendKaminoLendingTransaction(signed);
      if (!result.success) throw new Error(result.error || t('borrow.repayFail'));
      emitOperationReceipt({ kind: 'pagar_emprestimo', sent: isAllIntent ? fillMessage(t('borrow.receiptPayAll'), repayToken) : `${numeric} ${repayToken}`, detail: 'Kamino', txSignature: result.txSignature });
      setRepayToken(null);
      setRepayAmount('');
      window.dispatchEvent(new CustomEvent('portfolio-updated'));
      refresh();
    } catch (e: any) {
      toast.error(e.message || t('borrow.repayError'));
    } finally {
      setRepaying(false);
    }
  }

  async function executeAddCollateral() {
    if (!address || !addCollatToken || !addCollatAmount) return;
    const amt = parseFloat(addCollatAmount);
    if (isNaN(amt) || amt <= 0) { toast.error(t('toast.invalidAmount')); return; }
    setAddingCollat(true);
    try {
      const tx = await buildKaminoCollateralDepositTx(new PublicKey(address), addCollatToken, amt);
      const signed = await signVersionedTx(tx, address);
      const result = await sendKaminoLendingTransaction(signed);
      if (!result.success) throw new Error(result.error || t('borrow.addCollateralFail'));
      emitOperationReceipt({ kind: 'emprestar', title: t('borrow.addCollateralTitle'), sent: `${amt} ${addCollatToken}`, detail: 'Kamino', txSignature: result.txSignature });
      setAddCollatToken(null);
      setAddCollatAmount('');
      window.dispatchEvent(new CustomEvent('portfolio-updated'));
      refresh();
    } catch (e: any) {
      toast.error(e.message || t('borrow.genericError'));
    } finally {
      setAddingCollat(false);
    }
  }

  if (!isConnected) {
    return (
      <Card className="p-8 text-center bg-muted/40">
        <p className="text-muted-foreground">{t('earn.connectWalletTitle')}</p>
      </Card>
    );
  }

  const hasActiveBorrow = snapshot.borrows.length > 0;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-1">{t('borrow.title')}</h2>
        <p className="text-muted-foreground">
          {t('borrow.subtitle')}
        </p>
      </div>

      {/* Health Factor + posições ativas */}
      {hasActiveBorrow && (
        <section className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <RiskIcon className={`h-5 w-5 ${riskMeta.color}`} />
              <h3 className="font-semibold">{t('borrow.healthTitle')}</h3>
              <Badge variant="outline" className={riskMeta.color}>
                {t(riskMeta.labelKey)}
                {snapshot.healthFactor != null && ` • HF ${snapshot.healthFactor.toFixed(2)}`}
              </Badge>
            </div>
          </div>

          {snapshot.liquidationRisk === 'warn' && (
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 flex gap-2">
              <ShieldAlert className="h-4 w-4 text-warning mt-0.5" />
              <p className="text-sm text-yellow-200">
                {t('borrow.warnNearLiq')}
              </p>
            </div>
          )}
          {snapshot.liquidationRisk === 'danger' && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 flex gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive mt-0.5" />
              <p className="text-sm">
                <span className="font-semibold text-destructive">{t('borrow.dangerLiq')}</span>{' '}
                {t('borrow.dangerLiqBody')}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {snapshot.borrows.map((b) => {
              const tinfo = KAMINO_TOKENS[b.token];
              return (
                <Card key={`bor-${b.token}`} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{tinfo?.icon}</span>
                        <p className="font-medium">{t('borrow.owing')} {tinfo?.label || b.token}</p>
                        <Badge variant="secondary" className="text-[10px]">Kamino</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {b.amount.toLocaleString(numberLocale, { maximumFractionDigits: 6 })} {b.token}
                      </p>
                    </div>
                    <p className="font-semibold">{formatBrl(b.valueUsd * brl, numberLocale)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm" className="flex-1"
                      onClick={() => { setRepayToken(b.token); setRepayAmount(''); }}
                    >
                      {t('common.pay')}
                    </Button>
                  </div>
                </Card>
              );
            })}
            {snapshot.deposits.map((d) => {
              const tinfo = KAMINO_TOKENS[d.token];
              return (
                <Card key={`col-${d.token}`} className="p-4 space-y-3 border-dashed">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{tinfo?.icon}</span>
                        <p className="font-medium">{t('borrow.collateralLabel')} {tinfo?.label || d.token}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {d.amount.toLocaleString(numberLocale, { maximumFractionDigits: 6 })} {d.token}
                      </p>
                    </div>
                    <p className="font-semibold">{formatBrl(d.valueUsd * brl, numberLocale)}</p>
                  </div>
                  <Button
                    size="sm" variant="outline" className="w-full"
                    onClick={() => { setAddCollatToken(d.token); setAddCollatAmount(''); }}
                  >
                    {t('borrow.addMoreCollateral')}
                  </Button>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* CTA principal */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">{t('borrow.newLoanTitle')}</h4>
          <Badge className="bg-success/15 text-success border-success/30">{t("common.available")}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {t('borrow.newLoanBodyBefore')}{' '}<span className="font-medium text-foreground">{t('borrow.newLoanBodyEmphasis')}</span>{' '}{t('borrow.newLoanBodyAfter')}
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">{t('common.profile')}:</span> <span className="font-medium">{t('borrow.profileAdvanced')}</span></div>
          <div><span className="text-muted-foreground">{t('borrow.ltvMax')}</span> <span className="font-medium">50%</span></div>
          <div><span className="text-muted-foreground">{t('borrow.payment')}</span> <span className="font-medium">{t('borrow.paymentWhen')}</span></div>
          <div><span className="text-muted-foreground">{t('borrow.whaileFeeLabel')}</span> <span className="font-medium">{t('borrow.whaileFeeValue')}</span></div>
        </div>

        <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 flex gap-2">
          <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0 mt-0.5" />
          <div className="text-xs text-yellow-200 space-y-1">
            <p className="font-semibold">{t('borrow.riskTitle')}</p>
            <p>
              {t('borrow.riskBodyBefore')}{' '}<span className="font-semibold">{t('borrow.riskLiquidated')}</span>{' '}{t('borrow.riskBodyAfter')}
            </p>
          </div>
        </div>

        <Button className="w-full" onClick={() => setOpenWizard(true)}>
          {t('borrow.startCta')}
        </Button>
      </Card>

      {/* Wizard de Borrow */}
      <Dialog open={openWizard} onOpenChange={(o) => { if (!o) setOpenWizard(false); }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('borrow.wizardTitle')}</DialogTitle>
            <DialogDescription>{t('borrow.wizardDesc')}</DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {/* 1. Colateral */}
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('borrow.step1')}</label>
              <div className="grid grid-cols-2 gap-2">
                {COLLATERAL_TOKENS.map((tok) => (
                  <button
                    key={tok}
                    onClick={() => setCollateralToken(tok)}
                    className={`p-3 rounded-lg border text-left transition ${
                      collateralToken === tok ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{KAMINO_TOKENS[tok].icon}</span>
                      <span className="font-medium">{KAMINO_TOKENS[tok].label}</span>
                    </div>
                  </button>
                ))}
              </div>
              <Input
                type="number" placeholder="0.00" value={collateralAmount}
                onChange={(e) => setCollateralAmount(e.target.value)}
                min="0" step="any" disabled={submitting}
              />
              {collateralUsd > 0 && (
                <p className="text-xs text-muted-foreground">
                  ≈ {formatBrl(collateralUsd * brl, numberLocale)} {t('borrow.approxCollateral')}
                </p>
              )}
            </div>

            {/* 2. Borrow token + slider */}
            <div className="space-y-3">
              <label className="text-sm font-medium">{t('borrow.step2')}</label>
              <div className="grid grid-cols-2 gap-2">
                {BORROWABLE_TOKENS.map((tok) => (
                  <button
                    key={tok}
                    onClick={() => setBorrowToken(tok)}
                    className={`p-3 rounded-lg border text-left transition ${
                      borrowToken === tok ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{KAMINO_TOKENS[tok].icon}</span>
                      <span className="font-medium">{KAMINO_TOKENS[tok].label}</span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{t('borrow.conservative')}</span>
                  <span className="font-medium text-foreground">{borrowPct}% {t('borrow.pctOfLimit')}</span>
                  <span>{t('borrow.maxWhaile')}</span>
                </div>
                <Slider
                  value={[borrowPct]} min={10} max={100} step={5}
                  onValueChange={(v) => setBorrowPct(v[0])} disabled={collateralUsd <= 0 || submitting}
                />
                <div className="rounded-lg bg-muted/50 border p-3 text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t('borrow.youReceive')}</span>
                    <span className="font-semibold">
                      {targetBorrowAmount.toLocaleString(numberLocale, { maximumFractionDigits: 6 })} {borrowToken}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t('borrow.inBrl')}</span>
                    <span className="font-semibold">{formatBrl(targetBorrowUsd * brl, numberLocale)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{t('borrow.fee01')}</span>
                    <span>{formatUsd(borrowFeeUsd, numberLocale)} • {formatBrl(borrowFeeUsd * brl, numberLocale)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Risco */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                {t('borrow.step3')}
                <Info className="h-3.5 w-3.5 text-muted-foreground" />
              </label>
              <div className="rounded-lg border bg-card p-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('borrow.estHealth')}</span>
                  <span className={`font-semibold ${
                    !hypoHealthFactor ? '' :
                    hypoHealthFactor < 1.3 ? 'text-warning' :
                    hypoHealthFactor < 1.05 ? 'text-destructive' : 'text-success'
                  }`}>
                    {hypoHealthFactor ? hypoHealthFactor.toFixed(2) : '—'}
                  </span>
                </div>
                {liquidationPriceUsd && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t('borrow.liqPriceSol')}</span>
                    <span className="font-semibold">
                      {formatUsd(liquidationPriceUsd, numberLocale)} • {formatBrl(liquidationPriceUsd * brl, numberLocale)}
                    </span>
                  </div>
                )}
                <p className="text-xs text-muted-foreground pt-1">
                  {t('borrow.liqExplain')}
                </p>
              </div>

              <label className="flex items-start gap-2 text-sm cursor-pointer pt-2">
                <Checkbox
                  checked={acknowledgedRisk}
                  onCheckedChange={(v) => setAcknowledgedRisk(!!v)}
                  disabled={submitting}
                />
                <span>
                  {t('borrow.ackRisk')}
                </span>
              </label>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpenWizard(false)} disabled={submitting}>
              {t('common.cancel')}
            </Button>
            <Button onClick={executeBorrow} disabled={!canSubmitBorrow || submitting}>
              {submitting
                ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />{t('common.processing')}</>
                : t('borrow.confirmBorrow')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Pagar */}
      <Dialog open={!!repayToken} onOpenChange={(o) => { if (!o) setRepayToken(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('borrow.payTitle')} {repayToken && KAMINO_TOKENS[repayToken]?.label}</DialogTitle>
            <DialogDescription>{t('borrow.payDesc')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Input
              type="number" placeholder="0.00" value={repayAmount}
              onChange={(e) => setRepayAmount(e.target.value)}
              min="0" step="any" disabled={repaying}
            />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" disabled={repaying || !repayAmount}
                onClick={() => executeRepay(false)}>
                {repaying ? <Loader2 className="h-4 w-4 animate-spin" /> : t('borrow.payAmount')}
              </Button>
              <Button className="flex-1" disabled={repaying} onClick={() => executeRepay(true)}>
                {t('borrow.payAll')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Adicionar garantia */}
      <Dialog open={!!addCollatToken} onOpenChange={(o) => { if (!o) setAddCollatToken(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('borrow.addCollateralDialogTitle')} {addCollatToken && KAMINO_TOKENS[addCollatToken]?.label}</DialogTitle>
            <DialogDescription>{t('borrow.addCollateralDesc')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Input
              type="number" placeholder="0.00" value={addCollatAmount}
              onChange={(e) => setAddCollatAmount(e.target.value)}
              min="0" step="any" disabled={addingCollat}
            />
            <Button className="w-full" disabled={addingCollat || !addCollatAmount}
              onClick={executeAddCollateral}>
              {addingCollat
                ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />{t('common.processing')}</>
                : t('borrow.addCollateralCta')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
