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
import { Loader2 } from 'lucide-react';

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
    <LendingSupplyCard title="USDC · Jupiter" description="Seu USDC é emprestado via Jupiter Lend, gerando rendimento diário. Resgates dependem da liquidez disponível."
      annualRate={product.position?.annualRate} balance={balance} money={money} loading={product.loading} stale={product.stale} busy={product.busy} connected={Boolean(product.address)}
      onRefresh={() => void product.refresh()} onDeposit={() => { setAction('deposit'); setAmount(''); }} onWithdraw={() => { setAction('withdraw'); setAmount(''); }}
      notice={(product.error || product.readError) ? <p role="alert" className="text-sm text-destructive">{product.error || 'Não foi possível consultar o Jupiter. Atualize para conferir saldo e disponibilidade.'}</p> : undefined}
      pending={product.pending ? <div className="space-y-2"><p className="text-sm text-muted-foreground">Confirmação ou histórico pendente. Não repita a operação.</p><Button variant="outline" onClick={() => void product.reconcile()} disabled={product.busy}>Conferir confirmação</Button><a className="block text-sm text-primary underline" href={`https://solscan.io/tx/${product.pending.signature}`} target="_blank" rel="noreferrer">Comprovante digital</a></div> : undefined}
    />
    <Dialog open={Boolean(action)} onOpenChange={open => { if (!open && !product.busy) { setAction(null); setFormError(null); } }}>
      <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{action === 'deposit' ? 'Emprestar USDC' : 'Resgatar USDC'}, Jupiter Lend</DialogTitle><DialogDescription>Confira a operação antes de assinar com sua carteira.</DialogDescription></DialogHeader>
        <div className="space-y-4">
          {action !== 'redeem' ? <div className="space-y-2"><label htmlFor="jupiter-amount" className="text-sm font-medium">Quantia em USDC</label><Input id="jupiter-amount" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} disabled={product.busy} /><p className="text-xs text-muted-foreground">{action === 'deposit' ? 'Disponível' : 'Posição'}: {(action === 'deposit' ? walletBalance : balance) === null ? 'Indisponível' : `${fmt((action === 'deposit' ? walletBalance : balance) ?? 0)} USDC`}</p></div> : <p>Resgatar todas as cotas jlUSDC, aproximadamente {balance === null ? 'valor indisponível' : `${fmt(balance)} USDC`}.</p>}
          {action === 'withdraw' && <Button variant="outline" size="sm" disabled={product.busy || unavailable} onClick={() => setAction('redeem')}>Resgatar tudo</Button>}
          {product.readError && <div className="space-y-2"><p role="alert" className="text-sm text-destructive">Consulta do Jupiter indisponível. A assinatura fica bloqueada até uma leitura válida.</p><Button variant="outline" disabled={product.loading || product.busy} onClick={() => void product.refresh()}>Tentar novamente</Button></div>}
          <p className="text-xs text-muted-foreground break-all">Ativo: USDC · Solana<br />{JUPITER_EARN.asset}</p>
          <p className="text-sm text-muted-foreground">Taxas de rede e criação de contas em SOL. Mantenha 0,01 SOL disponível. Taxa Whaile: 5% sobre rendimento positivo verificável; cálculo indisponível sem base de investimento confirmada.</p>
          <p className="text-xs text-muted-foreground">Rendimento variável e não garantido. O valor resgatável depende da liquidez e dos limites Jupiter.</p>
          {(formError || product.error) && <p role="alert" className="text-sm text-destructive">{formError || product.error}</p>}
          <Button className="w-full" disabled={unavailable || product.busy || Boolean(product.pending) || (action !== 'redeem' && !amount)} onClick={() => void confirm()}>{product.busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Aguardando confirmação</> : 'Confirmar e assinar'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}