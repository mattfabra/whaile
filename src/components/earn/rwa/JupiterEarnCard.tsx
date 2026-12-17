import { useEffect, useState } from 'react';
import { LendingSupplyCard } from '@/components/lending/LendingSupplyCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/responsive-dialog';
import { useJupiterEarn } from '@/hooks/rwa/useJupiterEarn';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { emitOperationReceipt } from '@/utils/operationReceipt';
import { usdcUnits, JUPITER_EARN } from '@/services/solana/jupiterEarnRules';
import type { EarnAction } from '@/services/solana/jupiterEarn';
import { Loader2 } from 'lucide-react';
import { lendingUiBalance } from '@/lib/lending/lendingUiBalance';
import { useLanguage } from '@/contexts/LanguageContext';
import { fillMessage, intlLocale } from '@/lib/i18n/messages';

const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 6 });
export function JupiterEarnCard({ positionsOnly = false }: { positionsOnly?: boolean }) {
  const { t, locale } = useLanguage();
  const product = useJupiterEarn({ whaileConfirmed: true });
  const { rate } = useUsdBrlRate();
  const { getPriceBySymbol } = useCryptoPrices();
  const price = getPriceBySymbol('USDC')?.price;
  const [action, setAction] = useState<EarnAction | null>(null);
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const balance = product.position ? Number(product.position.assets) / 1e6 : null;
  const walletBalance = product.position ? Number(product.position.walletAssets) / 1e6 : null;
  const money = balance !== null && price && rate ? (balance * price * rate).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : t('common.unavailable');
  const amountNumber = Number(amount.replace(',', '.'));
  const depositUi = lendingUiBalance(amountNumber, walletBalance, product.loading || product.stale);
  const annualRate = product.position?.annualRate;
  const estimatedYear = action === 'deposit' && amountNumber > 0 && price && rate && annualRate != null && Number.isFinite(annualRate)
    ? amountNumber * price * rate * annualRate / 100 : null;
  const formatBrl = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (detail?.product !== JUPITER_EARN.key || positionsOnly) return;
      setAction(detail.action === 'withdraw' ? detail.fullWithdraw ? 'redeem' : 'withdraw' : 'deposit');
      setAmount(String(detail.amountUsdc ?? ''));
    };
    window.addEventListener('alfred-open-lending', handler);
    window.addEventListener('alfred-open-rwa', handler);
    const params = new URLSearchParams(window.location.search);
    if (!positionsOnly && (params.get('product') === JUPITER_EARN.key || params.get('rwa') === JUPITER_EARN.key)) {
      setAction(params.get('action') === 'withdraw' ? params.get('all') === 'true' ? 'redeem' : 'withdraw' : 'deposit');
      setAmount(params.get('amount') ?? '');
    }
    return () => { window.removeEventListener('alfred-open-lending', handler); window.removeEventListener('alfred-open-rwa', handler); };
  }, [positionsOnly]);
  if (positionsOnly && balance === 0 && !product.readError && !product.pending) return null;
  const unavailable = product.loading || product.stale || !product.position;
  const shownBalance = action === 'deposit' ? walletBalance : balance;
  const closeDialog = () => { if (!product.busy) { setAction(null); setFormError(null); } };
  const confirm = async () => {
    if (!action || unavailable) return;
    try { if (action !== 'redeem') usdcUnits(amount); } catch (e) { setFormError((e as Error).message); return; }
    setFormError(null);
    const result = await product.execute(action, amount);
    if (result.success) {
      emitOperationReceipt({ kind: action === 'deposit' ? 'emprestar' : 'resgatar', detail: 'Jupiter Lend, USDC', txSignature: result.txSignature });
      setAction(null);
    }
  };
  return <>
    <LendingSupplyCard title="USDC · Jupiter" description={t("lending.lendDesc")}
      annualRate={product.position?.annualRate} balance={balance} money={money} loading={product.loading} stale={product.stale} busy={product.busy} connected={Boolean(product.address)}
      onRefresh={() => void product.refresh()} onDeposit={() => { setAction('deposit'); setAmount(''); }} onWithdraw={() => { setAction('withdraw'); setAmount(''); }}
      notice={(product.error || product.readError) ? <p role="alert" className="text-sm text-destructive">{product.error || t('jupiter.queryFail')}</p> : undefined}
      pending={product.pending ? <div className="space-y-2"><p className="text-sm text-muted-foreground">{t('jlp.pendingConfirm')}</p><Button variant="outline" onClick={() => void product.reconcile()} disabled={product.busy}>{t('jlp.checkConfirm')}</Button><a className="block text-sm text-primary underline" href={`https://solscan.io/tx/${product.pending.signature}`} target="_blank" rel="noreferrer">{t('jlp.digitalReceipt')}</a></div> : undefined}
    />
    <Dialog open={Boolean(action)} onOpenChange={open => { if (!open) closeDialog(); }}>
      <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>{action === 'deposit' ? fillMessage(t('lending.lendTokenTitle'), 'USDC') : `${t('lending.redeemToken')} USDC`}</DialogTitle>
          <DialogDescription className="sr-only">Jupiter Lend · USDC</DialogDescription>
        </DialogHeader>
        <div className="min-w-0 pb-6 md:-mx-6 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-6 md:pb-0">
          <div className="space-y-4 py-2">
            {annualRate != null && Number.isFinite(annualRate) && (
              <div className="flex items-center justify-between text-sm">
                <span>{t('common.estimatedYield')}</span>
                <span className="font-medium">~{annualRate.toLocaleString(intlLocale(locale), { maximumFractionDigits: 1 })}% {t('common.perYear')}</span>
              </div>
            )}
            {action !== 'redeem' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="jupiter-amount">{action === 'deposit' ? t('lending.amountToLend') : `${t('lending.amountIn')} USDC`}</Label>
                  <span className="text-xs text-muted-foreground">{action === 'deposit' ? t('common.available') : t('common.yourDeposit')}: {shownBalance === null ? t('common.unavailable') : `${fmt(shownBalance)} USDC`}</span>
                </div>
                <div className="flex space-x-2">
                  <Input id="jupiter-amount" placeholder="0.00 USDC" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} disabled={product.busy} className={action === 'deposit' && depositUi.insufficient ? 'border-destructive' : ''} />
                  {action === 'deposit'
                    ? <Button variant="outline" type="button" disabled={product.busy || unavailable || walletBalance === null} onClick={() => setAmount(String(walletBalance))}>{t('common.useMax')}</Button>
                    : <Button variant="outline" type="button" disabled={product.busy || unavailable} onClick={() => setAction('redeem')}>{t('common.redeemAll')}</Button>}
                </div>
                {amountNumber > 0 && price && rate && <p className="text-xs text-muted-foreground">≈ {formatBrl(amountNumber * price * rate)}</p>}
                {action === 'deposit' && depositUi.insufficient && <p role="alert" className="text-xs text-destructive">{t('jupiter.insufficientUsdc')}</p>}
              </div>
            ) : (
              <p className="text-sm">{fillMessage(t('jupiter.redeemAllApprox'), balance === null ? t('jlp.valueUnavailable') : `${fmt(balance)} USDC`)}</p>
            )}
            {estimatedYear !== null && (
              <div className="space-y-3 rounded-md bg-muted p-4">
                <p className="text-sm font-medium">{t('lending.projectedEarnings')}</p>
                <dl className="space-y-1 text-xs">
                  {[{ label: t('jupiter.in1Month'), value: estimatedYear / 12 }, { label: t('jupiter.in6Months'), value: estimatedYear / 2 }, { label: t('jupiter.in1Year'), value: estimatedYear }].map(item => (
                    <div key={item.label} className="flex justify-between gap-2"><dt>{item.label}:</dt><dd className="font-medium">+{formatBrl(item.value)}</dd></div>
                  ))}
                </dl>
                <p className="border-t border-border pt-2 text-xs text-muted-foreground">{t('jupiter.estimateNote')}</p>
              </div>
            )}
            {product.readError && <div className="space-y-2"><p role="alert" className="text-sm text-destructive">{t('jupiter.queryBlocked')}</p><Button variant="outline" disabled={product.loading || product.busy} onClick={() => void product.refresh()}>{t('jlp.tryAgain')}</Button></div>}
            <div className="space-y-2 text-xs text-muted-foreground">
              <p>{t('jupiter.reviewLine')}</p>
              <p>{t('jupiter.feeNote')}</p>
              <p>{t('jupiter.yieldNote')}</p>
            </div>
            {(formError || product.error) && <p role="alert" className="text-sm text-destructive">{formError || product.error}</p>}
          </div>
        </div>
        <DialogFooter className="flex-shrink-0">
          <Button variant="outline" disabled={product.busy} onClick={closeDialog}>{t('common.cancel')}</Button>
          <Button disabled={unavailable || product.busy || Boolean(product.pending) || (action !== 'redeem' && !amount) || (action === 'deposit' && depositUi.disabled)} onClick={() => void confirm()}>{product.busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t('common.awaitingConfirm')}</> : action === 'deposit' ? t('jupiter.confirmLend') : t('jupiter.confirmRedeem')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}