import { useSyncExternalStore } from 'react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { readPortfolioPnl, subscribePortfolioPnl } from '@/services/alfred/portfolioPnl';

export function PortfolioPnlSummary() {
  const { walletAddress } = useUnifiedWallet();
  const pnl = useSyncExternalStore(subscribePortfolioPnl, () => readPortfolioPnl(walletAddress), () => null);
  const available = pnl?.totalBrl != null && pnl.totalPct != null;
  return <div className="space-y-1 text-sm" aria-label="Lucro ou prejuízo da carteira">
    <p className="text-muted-foreground">{pnl?.usesReference ? 'P/L estimado desde o saldo de referência' : 'P/L não realizado'}</p>
    {available ? <p className={pnl.totalBrl >= 0 ? 'text-success' : 'text-destructive'}>
      {pnl.totalBrl.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} ({pnl.totalPct.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%)
    </p> : <p className="text-muted-foreground">Indisponível: base de custo incompleta</p>}
    {available && pnl?.usesReference && <p className="text-xs text-muted-foreground">Custos registrados e primeiro saldo observado{pnl.referenceAt ? ` em ${new Date(pnl.referenceAt).toLocaleDateString('pt-BR')}` : ''}. Não representa o preço original de compras externas nem apuração fiscal.</p>}
  </div>;
}