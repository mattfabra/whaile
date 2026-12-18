import { useEffect, useState } from 'react';
import { LendingSupplyCard } from '@/components/lending/LendingSupplyCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/responsive-dialog';
import { useJupiterEarn } from '@/hooks/rwa/useJupiterEarn';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { emitOperationReceipt } from '@/utils/operationReceipt';
import { usdcUnits, JUPITER_EARN } from '@/services/solana/jupiterEarnRules';
import type { EarnAction } from '@/services/solana/jupiterEarn';
import { Loader2, TrendingUp } from 'lucide-react';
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
  const fmtBalance = (n: number) => n.toLocaleString(intlLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 6 });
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
    <LendingSupplyCard title="USDC · Jupiter" description={annualRate != null && Number.isFinite(annualRate) && annualRate > 0 ? fillMessage(t("lending.jupiterDesc"), `${annualRate.toLocaleString(intlLocale(locale), { maximumFractionDigits: 1 })}%`) : t("lending.jupiterDescNoRate")}
      annualRate={product.position?.annualRate} balance={balance} money={money} loading={product.loading} stale={product.stale} busy={product.busy} connected={Boolean(product.address)}
      onRefresh={() => void product.refresh()} onDeposit={() => { setAction('deposit'); setAmount(''); }} onWithdraw={() => { setAction('withdraw'); setAmount(''); }}
      notice={(product.error || product.readError) ? <p role="alert" className="text-sm text-destructive">{product.error || t('jupiter.queryFail')}</p> : undefined}
      pending={product.pending ? <div className="space-y-2"><p className="text-sm text-muted-foreground">{t('jlp.pendingConfirm')}</p><Button variant="outline" onClick={() => void product.reconcile()} disabled={product.busy}>{t('jlp.checkConfirm')}</Button><a className="block text-sm text-primary underline" href={`https://solscan.io/tx/${product.pending.signature}`} target="_blank" rel="noreferrer">{t('jlp.digitalReceipt')}</a></div> : undefined}
    />
    <Dialog open={Boolean(action)} onOpenChange={open => { if (!open) closeDialog(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{action === 'deposit' ? fillMessage(t('lending.lendTokenTitle'), 'USDC') : `${t('lending.redeemToken')} USDC`}</DialogTitle>
          <DialogDescription>{action === 'deposit' ? t('lending.askLendAmount') : t('lending.askRedeemAmount')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {action !== 'redeem' ? (
            <div className="space-y-2">
              <label htmlFor="jupiter-amount" className="text-sm font-medium">{t('lending.amountIn')} USDC</label>
              <Input id="jupiter-amount" placeholder="0.00" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} disabled={product.busy} className={action === 'deposit' && depositUi.insufficient ? 'border-destructive' : ''} />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {action === 'deposit' ? t('common.availableInWallet') : `${t('common.yourDeposit')}:`}{' '}
                  <span className="font-medium text-foreground">{shownBalance === null ? t('common.unavailable') : `${fmtBalance(shownBalance)} USDC`}</span>
                </span>
                {action === 'deposit'
                  ? <button type="button" className="text-primary font-medium hover:underline disabled:opacity-50" disabled={product.busy || unavailable || walletBalance === null} onClick={() => setAmount(String(walletBalance))}>{t('common.useMax')}</button>
                  : <button type="button" className="text-primary font-medium hover:underline disabled:opacity-50" disabled={product.busy || unavailable} onClick={() => setAction('redeem')}>{t('common.redeemAll')}</button>}
              </div>
              {amountNumber > 0 && price && rate && <p className="text-xs text-muted-foreground">≈ {formatBrl(amountNumber * price * rate)}</p>}
            </div>
          ) : (
            <p className="text-sm">{fillMessage(t('jupiter.redeemAllApprox'), balance === null ? t('jlp.valueUnavailable') : `${fmt(balance)} USDC`)}</p>
          )}
          {estimatedYear !== null && (
            <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="h-4 w-4 text-primary" />
                <span className="font-medium text-sm">{t('common.estimatedYield')}</span>
              </div>
              <dl className="space-y-1 text-sm">
                {[{ label: t('jupiter.in1Month'), value: estimatedYear / 12 }, { label: t('jupiter.in6Months'), value: estimatedYear / 2 }, { label: t('jupiter.in1Year'), value: estimatedYear }].map(item => (
                  <div key={item.label} className="flex justify-between"><dt className="text-muted-foreground">{item.label}</dt><dd className="font-medium text-primary">+{formatBrl(item.value)}</dd></div>
                ))}
              </dl>
              <p className="text-xs text-muted-foreground pt-1">{t('jupiter.estimateNote')}</p>
            </div>
          )}
          {/* Fees and conditions appear once there is something to review, before the confirm tap. */}
          {(action === 'redeem' || amountNumber > 0) && (
            <div className="space-y-2 text-xs text-muted-foreground">
              <p>{t('jupiter.feeNote')}</p>
              <p>{t('jupiter.yieldNote')}</p>
            </div>
          )}
          {product.readError && <div className="space-y-2"><p role="alert" className="text-sm text-destructive">{t('jupiter.queryBlocked')}</p><Button variant="outline" disabled={product.loading || product.busy} onClick={() => void product.refresh()}>{t('jlp.tryAgain')}</Button></div>}
          {action === 'deposit' && depositUi.insufficient && <p role="alert" className="text-sm text-destructive">{t('jupiter.insufficientUsdc')}</p>}
          {(formError || product.error) && <p role="alert" className="text-sm text-destructive">{formError || product.error}</p>}
          <Button className="w-full" disabled={unavailable || product.busy || Boolean(product.pending) || (action !== 'redeem' && !amount) || (action === 'deposit' && depositUi.disabled)} onClick={() => void confirm()}>{product.busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t('common.awaitingConfirm')}</> : action === 'deposit' ? t('jupiter.confirmLend') : t('jupiter.confirmRedeem')}</Button>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}