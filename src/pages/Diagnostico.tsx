import { useState, useCallback, useEffect } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, AlertTriangle, Loader2, Play } from 'lucide-react';
import { DIAGNOSTIC_CHECKS, runCheck, type CheckResult } from '@/services/diagnostics/checks';
import { usePositionsSnapshot } from '@/hooks/positions/usePositionsSnapshot';
import { fmtBRL, fmtUSD } from '@/utils/moneyDisplay';
import { useLanguage } from '@/contexts/LanguageContext';
import { fillMessage, type MessageKey } from '@/lib/i18n/messages';

type ResultMap = Record<string, CheckResult | 'running'>;

const StatusIcon = ({ r }: { r?: CheckResult | 'running' }) => {
  if (r === 'running') return <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />;
  if (!r) return <span className="h-4 w-4 rounded-full border border-muted-foreground/40 inline-block" />;
  if (r.status === 'ok') return <CheckCircle2 className="h-4 w-4 text-success" />;
  if (r.status === 'warn') return <AlertTriangle className="h-4 w-4 text-warning" />;
  return <XCircle className="h-4 w-4 text-destructive" />;
};

const GROUPS: Array<{ id: 'Infraestrutura' | 'Funções do servidor' | 'Cotações (sem assinar)'; titleKey: MessageKey }> = [
  { id: 'Infraestrutura', titleKey: 'diag.group.infra' },
  { id: 'Funções do servidor', titleKey: 'diag.group.server' },
  { id: 'Cotações (sem assinar)', titleKey: 'diag.group.quotes' },
];

const CHECKLIST_KEYS: MessageKey[] = [
  'diag.check.1',
  'diag.check.2',
  'diag.check.3',
  'diag.check.4',
  'diag.check.5',
  'diag.check.6',
  'diag.check.7',
  'diag.check.8',
  'diag.check.9',
];

const Diagnostico = () => {
  const { t } = useLanguage();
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

  useEffect(() => {
    document.title = t('diag.docTitle');
  }, [t]);

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 space-y-6 lg:max-w-6xl lg:px-6">


      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">{t('diag.title')}</h1>
        <p className="text-sm text-muted-foreground">
          {t('diag.subtitle')}
        </p>
      </header>

      <div className="flex items-center gap-3 flex-wrap">
        <Button onClick={runAll} disabled={running}>
          {running ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
          {t('diag.runAll')}
        </Button>
        {finished.length > 0 && (
          <div className="flex gap-2 text-xs">
            <Badge variant="outline" className="text-success border-success/40">{fillMessage(t('diag.okCount'), okCount)}</Badge>
            <Badge variant="outline" className="text-warning border-warning/40">{fillMessage(t('diag.warnCount'), warnCount)}</Badge>
            <Badge variant="outline" className="text-destructive border-destructive/40">{fillMessage(t('diag.failCount'), failCount)}</Badge>
          </div>
        )}
      </div>

      {GROUPS.map((group) => (
        <Card key={group.id}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t(group.titleKey)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {DIAGNOSTIC_CHECKS.filter((c) => c.group === group.id).map((check) => {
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
          <CardTitle className="text-base">{t('diag.consistencyTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-xs text-muted-foreground">
            {t('diag.consistencyHint')}
          </p>
          {!snapshot.isReady && <p className="text-sm text-muted-foreground">{t('diag.loadingPositions')}</p>}
          {snapshot.isReady && consistencyRows.length === 0 && (
            <p className="text-sm text-muted-foreground">{t('diag.noPositions')}</p>
          )}
          {consistencyRows.map((row) => {
            const expected = row.current - row.invested;
            const consistent = Math.abs(expected - row.variation) < 0.005;
            const variationText = `${row.variation >= 0 ? '+' : '-'}${toBrl(Math.abs(row.variation))}`;
            return (
              <div key={row.id} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
                <div className="pt-0.5">
                  {consistent ? (
                    <CheckCircle2 className="h-4 w-4 text-success" />
                  ) : (
                    <XCircle className="h-4 w-4 text-destructive" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{row.label}</div>
                  <div className="text-xs text-muted-foreground">
                    {fillMessage(
                      t('diag.rowSummary'),
                      toBrl(row.invested),
                      toBrl(row.current),
                      variationText,
                      row.days.toFixed(1),
                    )}
                  </div>
                  {!consistent && (
                    <div className="text-xs text-destructive">
                      {fillMessage(t('diag.divergence'), toBrl(expected), toBrl(row.variation))}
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
          <CardTitle className="text-base">{t('diag.checklistTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="text-sm text-muted-foreground space-y-1 list-decimal pl-5">
            {CHECKLIST_KEYS.map((key) => (
              <li key={key}>{t(key)}</li>
            ))}
          </ol>
          <p className="text-xs text-muted-foreground mt-3">
            {t('diag.checklistFooter')}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Diagnostico;
