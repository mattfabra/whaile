import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { getLogoForSymbol } from '@/config/tokenLogos';

type Props = {
  title: string;
  description: string;
  annualRate: number | null | undefined;
  balance: number | null;
  money: string;
  loading: boolean;
  stale: boolean;
  busy: boolean;
  connected: boolean;
  onRefresh: () => void;
  onDeposit: () => void;
  onWithdraw: () => void;
  notice?: ReactNode;
  pending?: ReactNode;
};

export function LendingSupplyCard({ title, description, annualRate, balance, money, loading, stale, busy, connected, onRefresh, onDeposit, onWithdraw, notice, pending }: Props) {
  const active = balance !== null && balance > 0;
  return (
    <Card className="p-5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <img src={getLogoForSymbol('USDC')} alt="USDC" className="h-8 w-8 shrink-0 rounded-full object-contain bg-background" />
          <h4 className="font-semibold">{title}</h4>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {active && <Badge variant="secondary" className="font-normal">Ativo</Badge>}
          <Button size="icon" variant="ghost" aria-label={`Atualizar ${title}`} disabled={busy || loading} onClick={onRefresh}><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></Button>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{description}</p>
      <dl className="text-sm divide-y divide-border/60">
        <div className="flex items-center justify-between gap-3 py-1.5"><dt className="text-muted-foreground">Perfil</dt><dd className="font-medium">Rendimento variável</dd></div>
        <div className="flex items-center justify-between gap-3 py-1.5"><dt className="text-muted-foreground">Rendimento estimado</dt><dd className="font-medium">{annualRate != null && Number.isFinite(annualRate) ? `~${annualRate.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% a.a.` : loading ? 'Consultando...' : 'Indisponível'}</dd></div>
        <div className="flex items-center justify-between gap-3 py-1.5"><dt className="text-muted-foreground">Frequência</dt><dd className="font-medium">Diária</dd></div>
        <div className="flex items-center justify-between gap-3 py-1.5"><dt className="text-muted-foreground">Moeda</dt><dd className="font-medium">Dólar (USDC)</dd></div>
        {active && <div className="flex items-start justify-between gap-3 py-1.5"><dt className="shrink-0 text-muted-foreground">Seu depósito</dt><dd className="text-right font-semibold">{balance.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} USDC{money !== 'Indisponível' && <span className="block font-normal text-muted-foreground">≈ {money}</span>}{stale && <span className="block font-normal text-muted-foreground">Última leitura</span>}</dd></div>}
      </dl>
      {notice}
      {pending || <div className="flex gap-2">
        <Button className="flex-1" disabled={!connected || busy} onClick={onDeposit}>Emprestar agora</Button>
        {active && <Button className="flex-1" variant="outline" disabled={busy || stale || loading} onClick={onWithdraw}>Resgatar</Button>}
      </div>}
    </Card>
  );
}