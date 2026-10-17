import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Banknote, ExternalLink, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useMoonPayOfframp, OfframpToken } from '@/hooks/useMoonPayOfframp';
import { PixBridgePanel } from '@/components/onramp/PixBridgePanel';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';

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
  const { walletAddress, solBalance, tokens, isBalanceReady } = useUnifiedWallet();
  const [method, setMethod] = useState<'pix' | 'moonpay'>('pix');
  const usdcBalance = tokens.reduce((sum, asset) => asset.mint === 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' ? sum + asset.amount : sum, 0);
  const balanceLabel = (amount: number, decimals: number) => !walletAddress
    ? 'Carteira não conectada'
    : !isBalanceReady ? 'Carregando...' : amount.toLocaleString('pt-BR', { maximumFractionDigits: decimals });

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

  const showPixNotice = method === 'pix';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md sm:max-h-[90dvh] sm:overflow-y-auto overscroll-contain [&>div:last-child]:gap-4">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-primary" />
            Sacar em reais (Pix)
          </DialogTitle>
          <DialogDescription className="text-xs">
            {showPixNotice
              ? 'Informe o valor em USDC e a chave Pix de destino. O valor chega em reais na sua conta.'
              : 'Venda cripto e receba em reais na sua conta bancária pela MoonPay. Você assina o envio na sua carteira.'}
          </DialogDescription>
        </DialogHeader>

        <div role="note" className="flex items-start gap-2 rounded-md bg-muted/40 p-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="text-xs leading-relaxed text-muted-foreground">Saques diretos via Pix estão em homologação final e sendo liberados gradualmente durante o beta.</p>
        </div>

        <section aria-label="Saldo disponível" className="space-y-2 py-3">
          <h3 className="text-sm font-semibold">Saldo disponível na carteira</h3>
          <dl className="divide-y divide-border text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 py-3"><dt className="text-muted-foreground">SOL</dt><dd className="whitespace-nowrap tabular-nums" data-testid="funds-sol-balance">{balanceLabel(solBalance, 9)}</dd></div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-3"><dt className="text-muted-foreground">USDC</dt><dd className="whitespace-nowrap tabular-nums" data-testid="funds-usdc-balance">{balanceLabel(usdcBalance, 6)}</dd></div>
          </dl>
          <p className="text-xs leading-relaxed text-muted-foreground">São os ativos livres na carteira, sem valores investidos. Reserve 0,01 SOL para as taxas de rede.</p>
        </section>

        <section aria-label="Alternativa de saque" className="space-y-3 border-t border-border py-4">
          <h3 className="text-sm font-semibold">Converter em reais fora do Whaile</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">Você pode enviar cripto para Binance, Mercado Bitcoin ou uma carteira pessoal. Em uma corretora, a conversão em reais e o saque via Pix dependem dos ativos, redes, limites e serviços disponíveis na sua conta.</p>
          <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-muted-foreground">
            <li>Na corretora ou carteira de destino, escolha um ativo aceito e copie o endereço de depósito na <strong className="text-foreground">rede Solana</strong>.</li>
            <li>No Whaile, abra Minha carteira e use Enviar. Confira o endereço, a rede e o valor antes de confirmar.</li>
            <li>Após o depósito chegar à corretora, converta para reais e solicite o Pix, se disponível.</li>
          </ol>
          <p className="text-xs leading-relaxed text-muted-foreground">Nunca envie para uma rede diferente. Confira taxas e depósito mínimo no destino; transferir para uma carteira pessoal não converte o valor em reais.</p>
        </section>

        <div role="tablist" aria-label="Formas de saque" className="grid grid-cols-2 gap-1 rounded-lg bg-muted/40 p-1">
          <Button variant="ghost" role="tab" aria-selected={showPixNotice} onClick={() => setMethod('pix')} className={`h-auto min-h-12 whitespace-normal px-2 py-2 text-xs ${showPixNotice ? 'bg-background text-foreground' : 'text-muted-foreground'}`}><span>Pix <span className="block text-[10px] text-muted-foreground">(Em breve / Beta)</span></span></Button>
          <Button variant="ghost" role="tab" aria-selected={!showPixNotice} onClick={() => setMethod('moonpay')} className={`min-h-12 text-xs ${!showPixNotice ? 'bg-background text-foreground' : 'text-muted-foreground'}`}>MoonPay</Button>
        </div>

        {showPixNotice ? (
          <PixBridgePanel walletAddress={walletAddress} mode="offramp" />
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
