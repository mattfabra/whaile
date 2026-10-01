import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Banknote, ExternalLink, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useMoonPayOfframp, OfframpToken } from '@/hooks/useMoonPayOfframp';

interface WithdrawFundsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultToken?: OfframpToken;
}

const TOKENS: { value: OfframpToken; label: string; sub: string }[] = [
  { value: 'SOL', label: 'SOL', sub: 'Solana nativo' },
  { value: 'USDC', label: 'USDC', sub: 'Stablecoin USD' },
  { value: 'USDT', label: 'USDT', sub: 'Stablecoin USD' },
];

export const WithdrawFundsModal: React.FC<WithdrawFundsModalProps> = ({ open, onOpenChange, defaultToken = 'SOL' }) => {
  const [token, setToken] = useState<OfframpToken>(defaultToken);
  const [available, setAvailable] = useState<boolean | null>(null);
  const { start, isOpening } = useMoonPayOfframp();

  useEffect(() => {
    if (!open) return;
    let active = true;
    (async () => {
      try {
        const { data } = await supabase.functions.invoke('moonpay-offramp', { body: { action: 'config' } });
        if (active) setAvailable(Boolean(data?.configured));
      } catch {
        if (active) setAvailable(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [open]);

  const handleWithdraw = async () => {
    await start({ token });
    onOpenChange(false);
  };

  const showPixNotice = true;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-primary" />
            {showPixNotice ? 'Saque em Reais (PIX) em Breve' : 'Sacar em reais'}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {showPixNotice
              ? 'O saque direto via PIX está em fase final de implementação. Por enquanto, para transformar seus fundos em reais, você pode transferir seus ativos (como USDC ou SOL) para uma corretora da sua confiança (Binance, Mercado Bitcoin, Phantom etc.) e realizar o saque por lá.'
              : 'Venda cripto e receba em reais na sua conta bancária pela MoonPay. Você assina o envio na sua carteira.'}
          </DialogDescription>
        </DialogHeader>

        {showPixNotice ? (
          <div className="space-y-3">
            <div className="flex gap-2 rounded-md bg-muted p-3">
              <AlertTriangle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                <strong className="text-foreground">Atenção à rede:</strong> certifique-se de selecionar a{' '}
                <strong className="text-foreground">Rede Solana</strong> no endereço de depósito da corretora para não perder seus ativos.
              </p>
            </div>
            <DialogFooter>
              <Button onClick={() => onOpenChange(false)} className="w-full">
                Entendi
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">O que você quer vender</label>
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

              <p className="text-[11px] text-muted-foreground">
                Você define o valor, faz a verificação e informa a conta de recebimento na tela da MoonPay. Depois, confirme o
                envio na sua carteira Whaile para concluir.
              </p>
            </div>

            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)} className="sm:flex-1">
                Cancelar
              </Button>
              <Button onClick={handleWithdraw} disabled={isOpening || available === null} className="sm:flex-1 gap-2">
                {isOpening ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Abrindo...
                  </>
                ) : (
                  <>
                    <ExternalLink className="h-4 w-4" />
                    Continuar
                  </>
                )}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
