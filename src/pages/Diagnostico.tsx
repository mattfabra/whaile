import { useState, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, AlertTriangle, Loader2, Play } from 'lucide-react';
import { DIAGNOSTIC_CHECKS, runCheck, type CheckResult } from '@/services/diagnostics/checks';
import { usePositionsSnapshot } from '@/hooks/positions/usePositionsSnapshot';
import { fmtBRL, fmtUSD } from '@/utils/moneyDisplay';

type ResultMap = Record<string, CheckResult | 'running'>;

const StatusIcon = ({ r }: { r?: CheckResult | 'running' }) => {
  if (r === 'running') return <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />;
  if (!r) return <span className="h-4 w-4 rounded-full border border-muted-foreground/40 inline-block" />;
  if (r.status === 'ok') return <CheckCircle2 className="h-4 w-4 text-green-500" />;
  if (r.status === 'warn') return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
  return <XCircle className="h-4 w-4 text-destructive" />;
};

const GROUPS = ['Infraestrutura', 'Funções do servidor', 'Cotações (sem assinar)'] as const;

const Diagnostico = () => {
  const [results, setResults] = useState<ResultMap>({});
  const [running, setRunning] = useState(false);
  const snapshot = usePositionsSnapshot();

  const runAll = useCallback(async () => {
    setRunning(true);
    setResults({});
    for (const check of DIAGNOSTIC_CHECKS) {
      setResults((prev) => ({ ...prev, [check.id]: 'running' }));
      const res = await runCheck(check);
      setResults((prev) => ({ ...prev, [check.id]: res }));
    }
    setRunning(false);
  }, []);

  const finished = Object.values(results).filter((r) => r !== 'running') as CheckResult[];
  const okCount = finished.filter((r) => r.status === 'ok').length;
  const warnCount = finished.filter((r) => r.status === 'warn').length;
  const failCount = finished.filter((r) => r.status === 'fail').length;

  const rate = snapshot.brlRate;
  const toBrl = (usd: number) => (rate ? fmtBRL(usd * rate) : fmtUSD(usd));

  const consistencyRows = [
    ...snapshot.stakingPositions.map((p) => ({
      id: p.id,
      label: p.title,
      invested: p.investedUsd,
      current: p.currentUsd,
      variation: p.variationUsd,
      days: p.daysActive,
    })),
    ...snapshot.rwaPositions.map((p) => ({
      id: p.id,
      label: p.asset,
      invested: p.balance,
      current: p.currentValueUsd,
      variation: p.yieldUsd,
      days: p.daysActive,
    })),
  ];

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 space-y-6">
      <Helmet>
        <title>Diagnóstico interno | Whaile</title>
        <meta name="description" content="Painel interno de verificação das integrações e operações da Whaile." />
      </Helmet>

      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Diagnóstico das operações</h1>
        <p className="text-sm text-muted-foreground">
          Checagens somente de leitura e cotação. Nenhuma transação é assinada ou enviada aqui.
        </p>
      </header>

      <div className="flex items-center gap-3 flex-wrap">
        <Button onClick={runAll} disabled={running}>
          {running ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
          Rodar tudo
        </Button>
        {finished.length > 0 && (
          <div className="flex gap-2 text-xs">
            <Badge variant="outline" className="text-green-600 border-green-600/40">{okCount} ok</Badge>
            <Badge variant="outline" className="text-yellow-600 border-yellow-600/40">{warnCount} atenção</Badge>
            <Badge variant="outline" className="text-destructive border-destructive/40">{failCount} falha</Badge>
          </div>
        )}
      </div>

      {GROUPS.map((group) => (
        <Card key={group}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{group}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {DIAGNOSTIC_CHECKS.filter((c) => c.group === group).map((check) => {
              const r = results[check.id];
              return (
                <div key={check.id} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
                  <div className="pt-0.5"><StatusIcon r={r} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{check.label}</div>
                    {r && r !== 'running' && (
                      <div className={`text-xs break-words ${r.status === 'fail' ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {r.detail}
                      </div>
                    )}
                  </div>
                  {r && r !== 'running' && (
                    <span className="text-xs text-muted-foreground shrink-0">{r.durationMs} ms</span>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Consistência das posições</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Números exatamente como o Alfred os recebe. Devem bater, linha a linha, com a aba Posições.
            A checagem acende vermelho quando rendimento ≠ (valor hoje − investido).
          </p>
          {!snapshot.isReady && <p className="text-sm text-muted-foreground">Carregando posições...</p>}
          {snapshot.isReady && consistencyRows.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma posição ativa nesta carteira.</p>
          )}
          {consistencyRows.map((row) => {
            const expected = row.current - row.invested;
            const consistent = Math.abs(expected - row.variation) < 0.005;
            return (
              <div key={row.id} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
                <div className="pt-0.5">
                  {consistent ? (
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-destructive" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{row.label}</div>
                  <div className="text-xs text-muted-foreground">
                    Investido {toBrl(row.invested)} · Vale hoje {toBrl(row.current)} ·{' '}
                    {row.variation >= 0 ? '+' : '-'}{toBrl(Math.abs(row.variation))} · {row.days.toFixed(1)} dias
                  </div>
                  {!consistent && (
                    <div className="text-xs text-destructive">
                      Divergência: esperado {toBrl(expected)}, recebido {toBrl(row.variation)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Checklist manual antes de publicar</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="text-sm text-muted-foreground space-y-1 list-decimal pl-5">
            <li>Swap: R$ 10 SOL para USDC e de volta.</li>
            <li>Staking Clássico (bSOL): depositar o mínimo, conferir principal e rendimento, resgatar.</li>
            <li>Staking Premium (jitoSOL): mesmo roteiro.</li>
            <li>Liquidez Zap-In: R$ 80 num par suportado, conferir os passos dos swaps, retirar.</li>
            <li>Renda Real: Dólar Rendendo, Crédito Privado e Ouro Digital — investir e resgatar.</li>
            <li>Ações tokenizadas: comprar e vender uma xStock.</li>
            <li>Alfred texto: pedir cada operação e conferir valor no modal e botão clicável.</li>
            <li>Alfred voz: mesma coisa por voz, conferir áudio e interrupção.</li>
            <li>Perguntar "como estão meus rendimentos" e comparar com a aba Posições.</li>
          </ol>
          <p className="text-xs text-muted-foreground mt-3">
            Para cada item: conferir o recibo da operação e se a posição aparece sem recarregar a página.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Diagnostico;
