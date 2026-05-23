import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, AlertTriangle, ExternalLink, CreditCard, Copy, Check } from 'lucide-react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { toast } from 'sonner';

interface AddFundsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultToken?: 'sol' | 'usdc_sol' | 'usdt_sol';
}

const TOKENS: { value: 'sol' | 'usdc_sol' | 'usdt_sol'; label: string; sub: string }[] = [
  { value: 'sol', label: 'SOL', sub: 'Solana nativo' },
  { value: 'usdc_sol', label: 'USDC', sub: 'Stablecoin USD' },
  { value: 'usdt_sol', label: 'USDT', sub: 'Stablecoin USD' },
];

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const AddFundsModal: React.FC<AddFundsModalProps> = ({ open, onOpenChange, defaultToken = 'sol' }) => {
  const { walletAddress } = useUnifiedWallet();
  const [token, setToken] = useState<'sol' | 'usdc_sol' | 'usdt_sol'>(defaultToken);
  const [url, setUrl] = useState<string | null>(null);
  const [env, setEnv] = useState<string>('STAGING');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isSandbox = env.toUpperCase().includes('STAG') || env.toUpperCase().includes('SAND') ||
                    (url?.includes('buy-sandbox.moonpay.com') ?? false);

  useEffect(() => {
    if (!open || !walletAddress) return;
    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      if (!cancelled) {
        controller.abort();
        setLoading(false);
        setError('MoonPay demorou para responder. Tente novamente em instantes.');
      }
    }, 12000);

    setLoading(true);
    setError(null);
    setUrl(null);

    fetch(`${SUPABASE_URL}/functions/v1/moonpay-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ walletAddress, defaultCurrencyCode: token, baseCurrencyCode: 'brl' }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.error || `Falha ao iniciar MoonPay (${response.status})`);
        }
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        if (!data?.url) throw new Error('URL não recebida');
        setError(null);
        setUrl(data.url);
        setEnv(data.env ?? 'STAGING');
      })
      .catch((e: any) => {
        if (cancelled) return;
        if (e?.name === 'AbortError') return;
        console.error('[AddFundsModal]', e);
        setError(e?.message || 'Falha ao iniciar MoonPay');
      })
      .finally(() => {
        if (!cancelled) {
          window.clearTimeout(timeoutId);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [open, walletAddress, token]);

  const openMoonPay = () => {
    if (!url) return;
    const w = window.open(url, 'moonpay-checkout', 'width=480,height=720,noopener,noreferrer');
    if (!w) {
      toast.error('Permita popups deste site para abrir o MoonPay');
    } else {
      toast.success('MoonPay aberto em nova janela');
    }
  };

  const copyAddress = async () => {
    if (!walletAddress) return;
    await navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" />
            Adicionar fundos
            {isSandbox && (
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-600 border border-yellow-500/30">
                SANDBOX
              </span>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Compre SOL, USDC ou USDT com cartão via MoonPay. {isSandbox && (<>Use cartão de teste <code className="px-1 rounded bg-muted">4000 0209 5159 5032</code>, validade futura, CVC <code className="px-1 rounded bg-muted">123</code>, OTP <code className="px-1 rounded bg-muted">123456</code>.</>)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">Token a receber</label>
            <div className="grid grid-cols-3 gap-2">
              {TOKENS.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setToken(t.value)}
                  className={`px-2 py-2 rounded-md border text-xs transition-colors ${
                    token === t.value ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted/50'
                  }`}
                >
                  <div className="font-semibold">{t.label}</div>
                  <div className="text-[10px] text-muted-foreground">{t.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1.5 block">Carteira de destino</label>
            <button
              onClick={copyAddress}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-border bg-muted/30 text-xs font-mono hover:bg-muted/50 transition-colors"
            >
              <span className="truncate">{walletAddress}</span>
              {copied ? <Check className="h-3.5 w-3.5 text-green-500 shrink-0" /> : <Copy className="h-3.5 w-3.5 shrink-0" />}
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-md bg-destructive/10 border border-destructive/30 text-xs">
              <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-destructive">{error}</p>
                <p className="text-muted-foreground mt-1">Verifique se as chaves MoonPay estão configuradas.</p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="sm:flex-1">
            Cancelar
          </Button>
          <Button
            onClick={openMoonPay}
            disabled={loading || !url || !!error}
            className="sm:flex-1 gap-2 bg-gradient-to-r from-primary to-accent"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Preparando...
              </>
            ) : (
              <>
                <ExternalLink className="h-4 w-4" />
                Abrir MoonPay
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
