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

const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 6 });
export function JupiterEarnCard({ positionsOnly = false }: { positionsOnly?: boolean }) {
  const { t } = useLanguage();
  const product = useJupiterEarn();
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
      notice={(product.error || product.readError) ? <p role="alert" className="text-sm text-destructive">{product.error || 'Não foi possível consultar o Jupiter. Atualize para conferir saldo e disponibilidade.'}</p> : undefined}
      pending={product.pending ? <div className="space-y-2"><p className="text-sm text-muted-foreground">Confirmação ou histórico pendente. Não repita a operação.</p><Button variant="outline" onClick={() => void product.reconcile()} disabled={product.busy}>Conferir confirmação</Button><a className="block text-sm text-primary underline" href={`https://solscan.io/tx/${product.pending.signature}`} target="_blank" rel="noreferrer">Comprovante digital</a></div> : undefined}
    />
    <Dialog open={Boolean(action)} onOpenChange={open => { if (!open && !product.busy) { setAction(null); setFormError(null); } }}>
      <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{action === 'deposit' ? `${t('lending.lendToken')} USDC` : `${t('lending.redeemToken')} USDC`}</DialogTitle><DialogDescription>{action === 'deposit' ? t('lending.amountIn') + ' USDC' : t('lending.redeemToken')}</DialogDescription></DialogHeader>
        <div className="space-y-4 py-2">
          {action !== 'redeem' ? <div className="space-y-2"><label htmlFor="jupiter-amount" className="text-sm font-medium">{t('lending.amountIn')} USDC</label><Input id="jupiter-amount" placeholder="0.00" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} disabled={product.busy} /><div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{action === 'deposit' ? t('common.available') : t('common.yourDeposit')}: {(action === 'deposit' ? walletBalance : balance) === null ? t('common.unavailable') : `${fmt((action === 'deposit' ? walletBalance : balance) ?? 0)} USDC`}</p>{action === 'deposit' && walletBalance !== null && <Button variant="ghost" size="sm" disabled={product.busy || unavailable} onClick={() => setAmount(String(walletBalance))}>{t("common.max")}</Button>}</div>{amountNumber > 0 && price && rate && <p className="text-xs text-muted-foreground">≈ {formatBrl(amountNumber * price * rate)}</p>}</div> : <p>Resgatar todo o depósito, aproximadamente {balance === null ? 'valor indisponível' : `${fmt(balance)} USDC`}.</p>}
          {estimatedYear !== null && <div className="space-y-2 border-t border-border pt-4"><div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /><span className="text-sm font-medium">{t("common.estimatedYield")}</span></div><dl className="space-y-1 text-sm">{[{ label: 'Em 1 mês', value: estimatedYear / 12 }, { label: 'Em 6 meses', value: estimatedYear / 2 }, { label: 'Em 1 ano', value: estimatedYear }].map(item => <div key={item.label} className="flex justify-between gap-2"><dt className="text-muted-foreground">{item.label}:</dt><dd className="font-medium text-primary">+{formatBrl(item.value)}</dd></div>)}</dl><p className="text-xs text-muted-foreground">Estimativa antes das taxas. Valores podem variar conforme as condições do mercado.</p></div>}
          {action === 'withdraw' && <Button variant="outline" size="sm" disabled={product.busy || unavailable} onClick={() => setAction('redeem')}>{t("common.redeemAll")}</Button>}
          {product.readError && <div className="space-y-2"><p role="alert" className="text-sm text-destructive">Consulta do Jupiter indisponível. A assinatura fica bloqueada até uma leitura válida.</p><Button variant="outline" disabled={product.loading || product.busy} onClick={() => void product.refresh()}>Tentar novamente</Button></div>}
          <p className="text-xs text-muted-foreground">Jupiter Lend · USDC · Solana. Você revisa e assina a operação na carteira.</p>
          <p className="text-xs text-muted-foreground">Mantenha 0,01 SOL para taxas de rede. A criação de contas pode exigir SOL adicional. Taxa Whaile: 5% sobre rendimento positivo confirmado, quando houver registro do investimento para calcular.</p>
          <p className="text-xs text-muted-foreground">Rendimento variável e não garantido. O resgate depende do saldo disponível e dos limites do Jupiter.</p>
          {(formError || product.error) && <p role="alert" className="text-sm text-destructive">{formError || product.error}</p>}
          {action === 'deposit' && depositUi.insufficient && <p role="alert" className="text-sm text-destructive">Saldo insuficiente de USDC para emprestar.</p>}
          <Button className="w-full" disabled={unavailable || product.busy || Boolean(product.pending) || (action !== 'redeem' && !amount) || (action === 'deposit' && depositUi.disabled)} onClick={() => void confirm()}>{product.busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Aguardando confirmação</> : action === 'deposit' ? 'Confirmar empréstimo' : 'Confirmar resgate'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}