import { useEffect, useState } from 'react';
import { LendingSupplyCard } from './LendingSupplyCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/responsive-dialog';
import { useKaminoJlp } from '@/hooks/lending/useKaminoJlp';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { KAMINO_JLP } from '@/services/solana/kaminoJlpRules';
import { usdcUnits } from '@/services/solana/jupiterEarnRules';
import type { JlpAction } from '@/services/solana/kaminoJlp';
import { Loader2 } from 'lucide-react';
import Decimal from 'decimal.js';
import { lendingUiBalance } from '@/lib/lending/lendingUiBalance';

const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 6 });
export function KaminoJlpCard({ request, onConfirmed, disabled = false }: { request?: { action: JlpAction; amount: string }; onConfirmed?: (signature: string) => Promise<void>; disabled?: boolean } = {}) {
  const product = useKaminoJlp({ receipt: !onConfirmed });
  const { rate } = useUsdBrlRate();
  const { getPriceBySymbol } = useCryptoPrices();
  const [action, setAction] = useState<JlpAction | null>(null);
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [review, setReview] = useState<{ wallet: string | null | undefined; obligation: string | undefined } | null>(null);
  const balance = product.position ? Number(product.position.assets) / 1e6 : null;
  const depositUi = lendingUiBalance(Number(amount.replace(',', '.')), product.position ? Number(product.position.walletAssets) / 1e6 : null, product.loading || product.stale);
  const price = getPriceBySymbol('USDC')?.price;
  const money = balance !== null && price && rate ? (balance * price * rate).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Indisponível';
  const open = (next: JlpAction, value = '') => { setAction(next); setAmount(value); setAcknowledged(false); setFormError(null); setReview({ wallet: product.address, obligation: product.position?.obligation }); };
  useEffect(() => { setAcknowledged(false); setReview(null); }, [product.address, product.position?.obligation]);
  let reviewedShares: string | null = null;
  let estimatedOutput: string | null = null;
  try { if (action !== 'deposit' && product.position) { reviewedShares = action === 'redeem' ? product.position.shares : new Decimal(usdcUnits(amount).toString()).mul(product.position.exchangeRate).ceil().toFixed(0); estimatedOutput = fmt(new Decimal(reviewedShares).div(product.position.exchangeRate).div(1e6).toNumber()); } } catch { /* Invalid or empty input has no estimate. */ }
  useEffect(() => {
    if (request) { open(request.action, request.amount); return; }
    const handler = (event: Event) => { const d = (event as CustomEvent).detail; if (d?.product !== KAMINO_JLP.key) return; open(d.action === 'withdraw' ? d.fullWithdraw ? 'redeem' : 'withdraw' : 'deposit', String(d.amountUsdc ?? '')); };
    window.addEventListener('alfred-open-lending', handler);
    const params = new URLSearchParams(window.location.search);
    if (params.get('product') === KAMINO_JLP.key) open(params.get('action') === 'withdraw' ? params.get('all') === 'true' ? 'redeem' : 'withdraw' : 'deposit', params.get('amount') ?? '');
    return () => window.removeEventListener('alfred-open-lending', handler);
  }, [request?.action, request?.amount]);
  const unavailable = disabled || product.loading || product.stale || !product.position;
  const confirm = async () => {
    if (!action || !acknowledged || unavailable || review?.wallet !== product.address || review?.obligation !== product.position?.obligation) return;
    try { if (action !== 'redeem') usdcUnits(amount); } catch (e) { setFormError((e as Error).message); return; }
    setFormError(null); const result = await product.execute(action, amount); if (result.success && result.txSignature) { setAction(null); try { await onConfirmed?.(result.txSignature); } catch { setFormError('Transação confirmada. Aviso pelo WhatsApp pendente; não repita.'); } }
  };
  return <>
    <LendingSupplyCard title="USDC · Kamino" description="Seu USDC é emprestado via Kamino Lend no mercado JLP, gerando rendimento diário. Resgates dependem da liquidez disponível."
      annualRate={product.position?.annualRate} balance={balance} money={money} loading={product.loading} stale={product.stale} busy={product.busy} connected={Boolean(product.address) && !disabled}
      onRefresh={() => void product.refresh()} onDeposit={() => open('deposit')} onWithdraw={() => open('withdraw')}
      notice={(product.error || product.readError) ? <p role="alert" className="text-sm text-destructive">{product.error || 'Não foi possível consultar o Kamino. Atualize para conferir saldo e disponibilidade.'}</p> : product.position && !product.position.depositEnabled ? <p role="alert" className="text-sm text-muted-foreground">Novos depósitos estão pausados pelo mercado Kamino JLP.</p> : undefined}
      pending={product.pending ? <div className="space-y-2"><p className="text-sm text-muted-foreground">Confirmação ou histórico pendente. Não repita a operação.</p><Button variant="outline" disabled={product.busy} onClick={() => void product.reconcile()}>Conferir confirmação</Button><a className="block text-sm text-primary underline" href={`https://solscan.io/tx/${product.pending.signature}`} target="_blank" rel="noreferrer">Comprovante digital</a></div> : undefined}
    />
    <Dialog open={Boolean(action)} onOpenChange={v => { if (!v && !product.busy) setAction(null); }}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{action === 'deposit' ? 'Emprestar' : 'Resgatar'} USDC, Kamino JLP</DialogTitle><DialogDescription>Revise antes de assinar com a carteira.</DialogDescription></DialogHeader><div className="space-y-4">
      {action !== 'redeem' ? <div className="space-y-2"><label htmlFor="kamino-jlp-amount" className="text-sm font-medium">Quantia em USDC</label><Input id="kamino-jlp-amount" inputMode="decimal" value={amount} onChange={e => { setAmount(e.target.value); setAcknowledged(false); }} disabled={product.busy || Boolean(request)} /><p className="text-xs text-muted-foreground">{action === 'deposit' ? 'Disponível na carteira' : 'Posição'}: {product.position ? fmt(Number(action === 'deposit' ? product.position.walletAssets : product.position.assets) / 1e6) : 'Indisponível'} USDC</p></div> : <p>Resgatar todas as cotas desta posição, aproximadamente {balance === null ? 'valor indisponível' : `${fmt(balance)} USDC`}.</p>}
      {action === 'withdraw' && !request && <Button variant="outline" size="sm" disabled={product.busy || unavailable} onClick={() => open('redeem')}>Resgatar tudo</Button>}
      {product.readError && <div className="space-y-2"><p role="alert" className="text-sm text-destructive">Consulta do Kamino indisponível. A assinatura fica bloqueada até uma leitura válida.</p><Button variant="outline" disabled={product.loading || product.busy} onClick={() => void product.refresh()}>Tentar novamente</Button></div>}
      {action === 'deposit' && product.position && !product.position.depositEnabled && <p role="alert" className="text-sm text-destructive">Depósitos pausados pelo mercado Kamino JLP.</p>}
      <p className="text-sm text-muted-foreground">Protocolo: Kamino Lend · Mercado JLP · Solana<br />Ativo: USDC, 6 casas decimais</p>
      {action !== 'deposit' && <p className="text-sm text-muted-foreground">Resgate estimado: {estimatedOutput ?? 'Indisponível'} USDC · Cotas: {reviewedShares ?? 'Indisponível'}. O valor recebido pode variar pela conversão das cotas e atualização do rendimento.</p>}
      <p className="text-xs text-muted-foreground break-all">Carteira: {product.address ?? 'Não conectada'}</p>
      <p className="text-xs text-muted-foreground break-all">Reserva: {KAMINO_JLP.reserve}<br />Posição: {product.position?.obligation ?? 'Indisponível'}</p>
      <p className="text-xs text-muted-foreground">Não é o mercado principal antigo. Há risco de perda se os empréstimos com garantia JLP não forem cobertos. Saques dependem da liquidez; rendimento não garantido.</p>
      <p className="text-xs text-muted-foreground">Mantenha 0,01 SOL além das taxas e da criação da posição. Taxa Whaile: 5% sobre rendimento positivo verificável; indisponível sem base confirmada.</p>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={acknowledged} onChange={e => { setAcknowledged(e.target.checked); setReview({ wallet: product.address, obligation: product.position?.obligation }); }} disabled={product.busy || unavailable} className="mt-1 accent-primary" />Revisei o mercado JLP, a quantia e os riscos.</label>
      {(formError || product.error) && <p role="alert" className="text-sm text-destructive">{formError || product.error}</p>}
      {action === 'deposit' && depositUi.insufficient && <p role="alert" className="text-sm text-destructive">Saldo insuficiente de USDC para emprestar.</p>}
      <Button className="w-full" disabled={unavailable || product.busy || Boolean(product.pending) || !acknowledged || (action === 'deposit' && (!product.position?.depositEnabled || depositUi.disabled)) || (action !== 'redeem' && !amount)} onClick={() => void confirm()}>{product.busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Aguardando confirmação</> : 'Confirmar e assinar'}</Button>
    </div></DialogContent></Dialog>
  </>;
}