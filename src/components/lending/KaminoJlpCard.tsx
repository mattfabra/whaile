import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/responsive-dialog';
import { useKaminoJlp } from '@/hooks/lending/useKaminoJlp';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { KAMINO_JLP } from '@/services/solana/kaminoJlpRules';
import { usdcUnits } from '@/services/solana/jupiterEarnRules';
import type { JlpAction } from '@/services/solana/kaminoJlp';
import { getLogoForSymbol } from '@/config/tokenLogos';
import { Loader2, RefreshCw } from 'lucide-react';
import Decimal from 'decimal.js';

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
    <Card className="p-5 space-y-3">
      <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><img src={getLogoForSymbol('USDC')} alt="USDC" className="h-8 w-8 rounded-full" /><div><h3 className="font-semibold">Kamino USDC</h3><p className="text-xs text-muted-foreground">Mercado JLP</p></div></div><Button size="icon" variant="ghost" aria-label="Atualizar Kamino USDC" disabled={product.busy} onClick={() => void product.refresh()}><RefreshCw className="h-4 w-4" /></Button></div>
      <p className="text-sm text-muted-foreground">Empreste USDC no mercado JLP da Kamino. Sua posição permanece separada do Kamino antigo.</p>
      <dl className="divide-y divide-border text-sm">
        <div className="flex justify-between gap-3 py-2"><dt className="text-muted-foreground">Rendimento estimado ao ano</dt><dd>{product.position?.annualRate != null ? `${fmt(product.position.annualRate)}%` : 'Indisponível'}</dd></div>
        <div className="flex justify-between gap-3 py-2"><dt className="text-muted-foreground">Seu depósito</dt><dd>{product.loading ? 'Consultando...' : balance === null ? 'Indisponível' : `${fmt(balance)} USDC`}{product.stale ? ' (última leitura)' : ''}</dd></div>
        <div className="flex justify-between gap-3 py-2"><dt className="text-muted-foreground">Vale hoje</dt><dd>{money}</dd></div>
      </dl>
      <p className="text-xs text-muted-foreground">Riscos de USDC, contratos e perdas nos empréstimos com garantia JLP. Rendimento variável; resgates dependem da liquidez.</p>
      {(product.error || product.readError) && <p role="alert" className="text-sm text-destructive">{product.error || 'Consulta indisponível. Saldo não tratado como zero.'}</p>}
      {product.pending ? <div className="space-y-2"><p className="text-sm text-muted-foreground">Confirmação ou histórico pendente. Não repita a operação.</p><Button variant="outline" disabled={product.busy} onClick={() => void product.reconcile()}>Conferir confirmação</Button><a className="block text-sm text-primary underline" href={`https://solscan.io/tx/${product.pending.signature}`} target="_blank" rel="noreferrer">Comprovante digital</a></div> : <div className="flex flex-wrap gap-2"><Button disabled={unavailable || product.busy || !product.position?.depositEnabled} onClick={() => open('deposit')}>Emprestar USDC</Button><Button variant="outline" disabled={unavailable || product.busy || !balance} onClick={() => open('withdraw')}>Resgatar</Button><Button variant="outline" disabled={unavailable || product.busy || !balance} onClick={() => open('redeem')}>Resgatar tudo</Button></div>}
    </Card>
    <Dialog open={Boolean(action)} onOpenChange={v => { if (!v && !product.busy) setAction(null); }}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{action === 'deposit' ? 'Emprestar' : 'Resgatar'} USDC, Kamino JLP</DialogTitle><DialogDescription>Revise antes de assinar com a carteira.</DialogDescription></DialogHeader><div className="space-y-4">
      {action !== 'redeem' ? <div className="space-y-2"><label htmlFor="kamino-jlp-amount" className="text-sm font-medium">Quantia em USDC</label><Input id="kamino-jlp-amount" inputMode="decimal" value={amount} onChange={e => { setAmount(e.target.value); setAcknowledged(false); }} disabled={product.busy || Boolean(request)} /><p className="text-xs text-muted-foreground">{action === 'deposit' ? 'Disponível na carteira' : 'Posição'}: {product.position ? fmt(Number(action === 'deposit' ? product.position.walletAssets : product.position.assets) / 1e6) : 'Indisponível'} USDC</p></div> : <p>Resgatar todas as cotas desta posição, aproximadamente {balance === null ? 'valor indisponível' : `${fmt(balance)} USDC`}.</p>}
      <p className="text-sm text-muted-foreground">Protocolo: Kamino Lend · Mercado JLP · Solana<br />Ativo: USDC, 6 casas decimais</p>
      {action !== 'deposit' && <p className="text-sm text-muted-foreground">Resgate estimado: {estimatedOutput ?? 'Indisponível'} USDC · Cotas: {reviewedShares ?? 'Indisponível'}. O valor recebido pode variar pela conversão das cotas e atualização do rendimento.</p>}
      <p className="text-xs text-muted-foreground break-all">Carteira: {product.address ?? 'Não conectada'}</p>
      <p className="text-xs text-muted-foreground break-all">Reserva: {KAMINO_JLP.reserve}<br />Posição: {product.position?.obligation ?? 'Indisponível'}</p>
      <p className="text-xs text-muted-foreground">Não é o mercado principal antigo. Há risco de perda se os empréstimos com garantia JLP não forem cobertos. Saques dependem da liquidez; rendimento não garantido.</p>
      <p className="text-xs text-muted-foreground">Mantenha 0,01 SOL além das taxas e da criação da posição. Taxa Whaile: 5% sobre rendimento positivo verificável; indisponível sem base confirmada.</p>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={acknowledged} onChange={e => { setAcknowledged(e.target.checked); setReview({ wallet: product.address, obligation: product.position?.obligation }); }} disabled={product.busy || unavailable} className="mt-1 accent-primary" />Revisei o mercado JLP, a quantia e os riscos.</label>
      {(formError || product.error) && <p role="alert" className="text-sm text-destructive">{formError || product.error}</p>}
      <Button className="w-full" disabled={unavailable || product.busy || Boolean(product.pending) || !acknowledged || (action !== 'redeem' && !amount)} onClick={() => void confirm()}>{product.busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Aguardando confirmação</> : 'Confirmar e assinar'}</Button>
    </div></DialogContent></Dialog>
  </>;
}