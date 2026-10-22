import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/responsive-dialog';
import { useJupiterEarn } from '@/hooks/rwa/useJupiterEarn';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { emitOperationReceipt } from '@/utils/operationReceipt';
import { usdcUnits, JUPITER_EARN } from '@/services/solana/jupiterEarnRules';
import type { EarnAction } from '@/services/solana/jupiterEarn';
import { Loader2, RefreshCw } from 'lucide-react';

const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 6 });
export function JupiterEarnCard({ positionsOnly = false }: { positionsOnly?: boolean }) {
  const product = useJupiterEarn();
  const { rate } = useUsdBrlRate();
  const { getPriceBySymbol } = useCryptoPrices();
  const price = getPriceBySymbol('USDC')?.price;
  const [action, setAction] = useState<EarnAction | null>(null);
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const balance = product.position ? Number(product.position.assets) / 1e6 : null;
  const walletBalance = product.position ? Number(product.position.walletAssets) / 1e6 : null;
  const money = balance !== null && price && rate ? (balance * price * rate).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Indisponível';
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (detail?.product !== JUPITER_EARN.key || positionsOnly) return;
      setAction(detail.action === 'withdraw' ? detail.fullWithdraw ? 'redeem' : 'withdraw' : 'deposit');
      setAmount(String(detail.amountUsdc ?? ''));
    };
    window.addEventListener('alfred-open-rwa', handler);
    const params = new URLSearchParams(window.location.search);
    if (!positionsOnly && params.get('rwa') === JUPITER_EARN.key) {
      setAction(params.get('action') === 'withdraw' ? params.get('all') === 'true' ? 'redeem' : 'withdraw' : 'deposit');
      setAmount(params.get('amount') ?? '');
    }
    return () => window.removeEventListener('alfred-open-rwa', handler);
  }, [positionsOnly]);
  if (positionsOnly && balance === 0 && !product.readError && !product.pending) return null;
  const unavailable = product.loading || product.stale || !product.position;
  const confirm = async () => {
    if (!action) return;
    try { if (action !== 'redeem') usdcUnits(amount); } catch (e) { setFormError((e as Error).message); return; }
    setFormError(null);
    const result = await product.execute(action, amount);
    if (result.success) {
      emitOperationReceipt({ kind: action === 'deposit' ? 'renda_real' : 'renda_real_resgate', detail: 'Jupiter Lend, USDC', txSignature: result.txSignature });
      setAction(null);
    }
  };
  return <>
    <Card className="p-5 space-y-4">
      <div className="flex items-start justify-between gap-3"><h4 className="font-semibold">Jupiter Lend</h4><Button size="icon" variant="ghost" aria-label="Atualizar posição Jupiter" disabled={product.busy} onClick={() => void product.refresh()}><RefreshCw className="h-4 w-4" /></Button></div>
      <p className="text-sm text-muted-foreground">Forneça USDC ao protocolo de empréstimos Jupiter para rendimento DeFi variável. Não é um investimento em Tesouro nem em ativos do mundo real.</p>
      <dl className="divide-y divide-border text-sm">
        <div className="flex justify-between gap-3 py-2"><dt className="text-muted-foreground">Rendimento estimado ao ano</dt><dd>{product.position?.annualRate !== null && product.position?.annualRate !== undefined ? `${fmt(product.position.annualRate)}%` : 'Indisponível'}</dd></div>
        <div className="flex justify-between gap-3 py-2"><dt className="text-muted-foreground">Posição em USDC</dt><dd>{product.loading ? 'Consultando...' : balance === null ? 'Indisponível' : `${fmt(balance)} USDC`}{product.stale ? ' (última leitura)' : ''}</dd></div>
        <div className="flex justify-between gap-3 py-2"><dt className="text-muted-foreground">Vale hoje</dt><dd>{money}</dd></div>
        <div className="flex justify-between gap-3 py-2"><dt className="text-muted-foreground">Depositado / rendimento acumulado</dt><dd>Indisponível</dd></div>
      </dl>
      <p className="text-xs text-muted-foreground">Riscos de contrato, liquidez e USDC. Retiradas dependem da liquidez e dos limites do protocolo. Rendimento não garantido.</p>
      {(product.error || product.readError) && <p role="alert" className="text-sm text-destructive">{product.error || 'Consulta indisponível. O saldo não foi tratado como zero.'}</p>}
      {product.pending ? <div className="space-y-2"><p className="text-sm text-muted-foreground">Operação enviada. Confirmação ou registro do histórico pendente; não repita.</p><Button variant="outline" onClick={() => void product.reconcile()} disabled={product.busy}>Conferir confirmação</Button><a className="ml-3 text-sm text-primary underline" href={`https://solscan.io/tx/${product.pending.signature}`} target="_blank" rel="noreferrer">Comprovante digital</a></div> : <div className="flex flex-wrap gap-2"><Button disabled={unavailable || product.busy} onClick={() => { setAction('deposit'); setAmount(''); }}>Fornecer USDC</Button><Button variant="outline" disabled={unavailable || product.busy || !balance} onClick={() => { setAction('withdraw'); setAmount(''); }}>Retirar</Button><Button variant="outline" disabled={unavailable || product.busy || !balance} onClick={() => setAction('redeem')}>Retirar tudo</Button></div>}
    </Card>
    <Dialog open={Boolean(action)} onOpenChange={open => { if (!open && !product.busy) { setAction(null); setFormError(null); } }}>
      <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{action === 'deposit' ? 'Fornecer USDC' : 'Retirar USDC'}, Jupiter Lend</DialogTitle><DialogDescription>Confira a operação antes de assinar com sua carteira.</DialogDescription></DialogHeader>
        <div className="space-y-4">
          {action !== 'redeem' ? <div className="space-y-2"><label htmlFor="jupiter-amount" className="text-sm font-medium">Quantia em USDC</label><Input id="jupiter-amount" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} disabled={product.busy} /><p className="text-xs text-muted-foreground">{action === 'deposit' ? 'Disponível' : 'Posição'}: {fmt((action === 'deposit' ? walletBalance : balance) ?? 0)} USDC</p></div> : <p>Resgatar todas as cotas jlUSDC, aproximadamente {fmt(balance ?? 0)} USDC.</p>}
          <p className="text-xs text-muted-foreground break-all">Ativo: USDC · Solana<br />{JUPITER_EARN.asset}</p>
          <p className="text-sm text-muted-foreground">Taxas de rede e criação de contas em SOL. Mantenha 0,01 SOL disponível. Taxa Whaile: 5% sobre rendimento positivo verificável; cálculo indisponível sem base de investimento confirmada.</p>
          <p className="text-xs text-muted-foreground">Rendimento variável e não garantido. O valor resgatável depende da liquidez e dos limites Jupiter.</p>
          {(formError || product.error) && <p role="alert" className="text-sm text-destructive">{formError || product.error}</p>}
          <Button className="w-full" disabled={product.busy || Boolean(product.pending) || (action !== 'redeem' && !amount)} onClick={() => void confirm()}>{product.busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Aguardando confirmação</> : 'Confirmar e assinar'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}