import { RAMP_PARTNER_NOTICE } from '@/config/legal';
import React, { useEffect, useState } from 'react';
import { RAMP_PARTNER_NOTICE } from '@/config/legal';
import { QRCodeSVG } from 'qrcode.react';
import { RAMP_PARTNER_NOTICE } from '@/config/legal';
import { Loader2, Copy, Check, ExternalLink, ShieldCheck } from 'lucide-react';
import { RAMP_PARTNER_NOTICE } from '@/config/legal';
import { Button } from '@/components/ui/button';
import { RAMP_PARTNER_NOTICE } from '@/config/legal';
import { toast } from 'sonner';
import { RAMP_PARTNER_NOTICE } from '@/config/legal';
import { useBridgePix, BridgeStatus } from '@/hooks/useBridgePix';
import { RAMP_PARTNER_NOTICE } from '@/config/legal';
import { useAuth } from '@/contexts/AuthContext';

const PRESETS = [50, 100, 250, 500];
const STATE_LABEL: Record<string, string> = {
  awaiting_funds: 'Aguardando pagamento',
  funds_received: 'Pagamento recebido',
  payment_submitted: 'Enviando para sua carteira',
  payment_processed: 'Concluído',
  in_review: 'Em análise',
  returned: 'Devolvido',
  error: 'Erro',
  canceled: 'Cancelado',
};
const parseBrl = (s: string) => Number(s.replace(/\./g, '').replace(',', '.')) || 0;

function CopyRow({ value, label }: { value: string; label: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={async () => { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 2000); }}
      className="w-full flex items-center justify-between gap-2 rounded-md bg-muted/40 px-3 py-2 text-left text-xs hover:bg-muted/60 transition-colors"
    >
      <span className="min-w-0">
        <span className="block text-[10px] text-muted-foreground">{label}</span>
        <span className="block truncate font-mono">{value}</span>
      </span>
      {ok ? <Check className="h-3.5 w-3.5 text-success shrink-0" /> : <Copy className="h-3.5 w-3.5 shrink-0" />}
    </button>
  );
}

export const PixBridgePanel: React.FC<{ walletAddress?: string | null; mode?: 'onramp' | 'offramp' }> = ({ walletAddress, mode = 'onramp' }) => {
  const api = useBridgePix();
  const { user } = useAuth();
  const [status, setStatus] = useState<BridgeStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState(100);
  const [custom, setCustom] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(user?.email ?? '');
  const [pixKey, setPixKey] = useState('');
  const [result, setResult] = useState<any>(null);
  const [state, setState] = useState<string | null>(null);

  useEffect(() => {
    api.status().then(setStatus).catch(() => setStatus({ configured: false }));
  }, [api]);

  useEffect(() => {
    if (!result?.transferId) return;
    const id = setInterval(() => {
      api.transferStatus(result.transferId).then((r: any) => setState(r.state)).catch(() => {});
    }, 8000);
    return () => clearInterval(id);
  }, [result?.transferId, api]);

  const value = custom ? parseBrl(custom) : amount;

  const run = async (fn: () => Promise<any>) => {
    setLoading(true);
    try { return await fn(); } catch (e: any) { toast.error(e?.message || 'Não foi possível concluir'); } finally { setLoading(false); }
  };

  if (!status) return <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  if (!status.configured) return <p className="px-4 sm:px-0 text-xs text-muted-foreground">Pix indisponível no momento.</p>;

  const sandbox = status.environment !== 'production' && (
    <p className="text-[10px] text-muted-foreground">Ambiente de testes: nenhum dinheiro real é movimentado.</p>
  );

  if (!status.hasCustomer || (status.kycStatus && status.kycStatus !== 'approved')) {
    return (
      <div className="space-y-3 px-4 sm:px-0">
        <div className="flex gap-2 rounded-md bg-muted/40 p-3">
          <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground">Para usar o Pix, faça uma verificação rápida de identidade uma única vez.</p>
        </div>
        {status.kycLink ? (
          <div className="space-y-2">
            {status.tosLink && status.tosStatus !== 'approved' && (
              <Button variant="outline" className="w-full gap-2" onClick={() => window.open(status.tosLink!, '_blank')}>
                <ExternalLink className="h-4 w-4" /> Aceitar termos
              </Button>
            )}
            <Button className="w-full gap-2" onClick={() => window.open(status.kycLink!, '_blank')}>
              <ExternalLink className="h-4 w-4" /> Continuar verificação
            </Button>
            <Button variant="ghost" className="w-full text-xs" onClick={() => api.status().then(setStatus)}>Já concluí, atualizar</Button>
          </div>
        ) : (
          <>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome completo"
              className="w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-base sm:text-xs outline-none focus:border-primary" />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" type="email"
              className="w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-base sm:text-xs outline-none focus:border-primary" />
            <Button className="w-full" disabled={loading || name.length < 3 || !email.includes('@')}
              onClick={() => run(async () => { await api.startKyc(name, email); setStatus(await api.status()); })}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Iniciar verificação'}
            </Button>
          </>
        )}
        {sandbox}
      </div>
    );
  }

  if (result) {
    const label = STATE_LABEL[state ?? result.state] ?? (state ?? result.state ?? 'Processando');
    return (
      <div className="space-y-3 px-4 sm:px-0">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Status</span>
          <span className="font-medium">{label}</span>
        </div>
        {mode === 'onramp' ? (
          <>
            {result.pix?.brCode && (
              <div className="flex justify-center rounded-md bg-foreground p-3">
                <QRCodeSVG value={result.pix.brCode} size={176} />
              </div>
            )}
            {result.pix?.brCode && <CopyRow label="Pix Copia e Cola" value={result.pix.brCode} />}
            {result.pix?.pixKey && <CopyRow label="Chave / referência" value={String(result.pix.pixKey)} />}
            {!result.pix?.brCode && !result.pix?.pixKey && (
              <p className="text-xs text-muted-foreground">Cobrança criada. As instruções de pagamento aparecerão em instantes.</p>
            )}
            <p className="text-[11px] text-muted-foreground">Você recebe USDC na sua carteira assim que o Pix for confirmado.</p>
          </>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">Envie exatamente o valor abaixo em USDC (rede Solana) para concluir o saque.</p>
            {result.deposit?.toAddress && <CopyRow label="Endereço de envio" value={result.deposit.toAddress} />}
            <CopyRow label="Valor" value={`${result.deposit?.amount} USDC`} />
          </>
        )}
        <Button variant="outline" className="w-full" onClick={() => { setResult(null); setState(null); }}>Nova operação</Button>
        {sandbox}
      </div>
    );
  }

  const amountBlock = (
    <div>
      <label className="text-xs text-muted-foreground mb-1.5 block">{mode === 'onramp' ? 'Valor em reais' : 'Valor em USDC'}</label>
      {mode === 'onramp' && (
        <div className="grid grid-cols-4 gap-2 mb-2">
          {PRESETS.map((v) => (
            <button key={v} onClick={() => { setAmount(v); setCustom(''); }}
              className={`px-2 py-2 rounded-md border text-xs whitespace-nowrap tabular-nums transition-colors ${!custom && amount === v ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted/50'}`}>
              R$ {v}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 focus-within:border-primary">
        <span className="text-xs text-muted-foreground">{mode === 'onramp' ? 'R$' : 'USDC'}</span>
        <input inputMode="decimal" placeholder={mode === 'onramp' ? 'Outro valor' : '0,00'} value={custom}
          onChange={(e) => setCustom(e.target.value.replace(/[^0-9.,]/g, ''))}
          className="w-full bg-transparent py-2 text-base sm:text-xs tabular-nums outline-none placeholder:text-muted-foreground" />
      </div>
    </div>
  );

  if (mode === 'offramp') {
    const usdc = parseBrl(custom);
    return (
      <div className="space-y-3 px-4 sm:px-0">
        {amountBlock}
        <input value={pixKey} onChange={(e) => setPixKey(e.target.value)} placeholder="Chave Pix de destino"
          className="w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-base sm:text-xs outline-none focus:border-primary" />
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do titular"
          className="w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-base sm:text-xs outline-none focus:border-primary" />
        <Button className="w-full" disabled={loading || !walletAddress || usdc < 1 || pixKey.length < 3 || name.length < 3}
          onClick={() => run(async () => setResult(await api.createOfframp({ amountUsdc: usdc, walletAddress: walletAddress!, pixKey, ownerName: name })))}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Solicitar saque'}
        </Button>
        {sandbox}
      </div>
    );
  }

  return (
    <div className="space-y-3 px-4 sm:px-0">
      {amountBlock}
      <p className="text-[11px] leading-relaxed text-muted-foreground">{RAMP_PARTNER_NOTICE}</p>
      <p className="rounded-md bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
        O Pix precisa sair de uma conta no mesmo CPF da sua verificação. Você recebe em USDC na sua carteira.
      </p>
      <Button className="w-full" disabled={loading || !walletAddress || value < 10}
        onClick={() => run(async () => setResult(await api.createOnramp(value, walletAddress!)))}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Gerar Pix'}
      </Button>
      {sandbox}
    </div>
  );
};
