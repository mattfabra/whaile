import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Loader2, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';

interface AddFundsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultToken?: 'sol' | 'usdc_sol' | 'usdt_sol';
}

export const AddFundsModal: React.FC<AddFundsModalProps> = ({ open, onOpenChange, defaultToken = 'sol' }) => {
  const { walletAddress } = useUnifiedWallet();
  const [url, setUrl] = useState<string | null>(null);
  const [env, setEnv] = useState<string>('STAGING');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !walletAddress) return;
    setLoading(true);
    setError(null);
    setUrl(null);

    supabase.functions
      .invoke('moonpay-session', {
        body: {
          walletAddress,
          defaultCurrencyCode: defaultToken,
          baseCurrencyCode: 'brl',
        },
      })
      .then(({ data, error }) => {
        if (error) throw error;
        if (!data?.url) throw new Error('URL não recebida');
        setUrl(data.url);
        setEnv(data.env ?? 'STAGING');
      })
      .catch((e: any) => {
        console.error('[AddFundsModal]', e);
        setError(e?.message || 'Falha ao iniciar MoonPay');
      })
      .finally(() => setLoading(false));
  }, [open, walletAddress, defaultToken]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl h-[85vh] p-0 overflow-hidden flex flex-col">
        <DialogHeader className="px-4 pt-4 pb-2 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-base">
            Adicionar fundos
            {env === 'STAGING' && (
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-600 border border-yellow-500/30">
                SANDBOX
              </span>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Compre SOL, USDC ou USDT com cartão. Em sandbox use <code>4000 0209 5159 5032</code>.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 relative bg-muted/30">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center p-6">
              <AlertTriangle className="h-8 w-8 text-destructive" />
              <p className="text-sm font-medium text-destructive">{error}</p>
              <p className="text-xs text-muted-foreground">Verifique se as chaves MoonPay foram configuradas.</p>
            </div>
          )}
          {url && !loading && !error && (
            <iframe
              src={url}
              title="MoonPay"
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; camera; gyroscope; payment"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
