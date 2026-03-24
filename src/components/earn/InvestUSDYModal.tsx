import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useJupiterSwap } from '@/hooks/useJupiterSwap';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, Info } from 'lucide-react';

interface InvestUSDYModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export const InvestUSDYModal = ({ open, onOpenChange, onSuccess }: InvestUSDYModalProps) => {
  const [amount, setAmount] = useState('');
  const [success, setSuccess] = useState(false);
  const { address } = useUnifiedWallet();
  const { quote, isLoadingQuote, isExecuting, quoteError, fetchQuote, executeSwap, clearQuote } = useJupiterSwap();
  const { rate } = useUsdBrlRate();

  const numAmount = parseFloat(amount) || 0;

  const formatBrl = (value: number) =>
    value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const yield6m = numAmount * 0.025;
  const yield1y = numAmount * 0.05;
  const total1y = numAmount + yield1y;

  useEffect(() => {
    if (numAmount > 0 && open) {
      fetchQuote('USDC', 'USDY', numAmount);
    } else {
      clearQuote();
    }
  }, [numAmount, open]);

  useEffect(() => {
    if (!open) {
      setAmount('');
      setSuccess(false);
      clearQuote();
    }
  }, [open]);

  const handleConfirm = async () => {
    if (!address || !quote) return;

    const result = await executeSwap();

    if (result.success) {
      try {
        await supabase.from('rwa_investments' as any).insert({
          wallet_address: address,
          asset: 'USDY',
          amount_usdc: quote.inputAmount,
          amount_usdy: quote.outputAmount,
          tx_hash: result.txSignature || null,
        });
      } catch (e) {
        console.warn('[RWA] Failed to save investment:', e);
      }

      setSuccess(true);
      toast.success('Investimento realizado com sucesso!');
      onSuccess?.();
    } else {
      toast.error(result.error || 'Erro ao realizar investimento');
    }
  };

  if (!address) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Investir em Títulos do Governo Americano</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <Info className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">
              Conecte sua carteira Whaile para investir
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (success) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Investimento realizado!</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
            <p className="text-sm text-muted-foreground">
              Investimento realizado com sucesso! Seu comprovante digital de investimento está na sua carteira.
            </p>
            <Button onClick={() => onOpenChange(false)} className="w-full">
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Investir em Títulos do Governo Americano</DialogTitle>
          <DialogDescription>
            Seu dinheiro é aplicado em títulos do governo dos Estados Unidos. Rendimento estimado de 5% ao ano em dólar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Quantidade de USDC a investir</label>
            <Input
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={isExecuting}
            />
            {numAmount > 0 && rate && (
              <p className="text-xs text-muted-foreground">
                ≈ R$ {formatBrl(numAmount * rate)}
              </p>
            )}
          </div>

          {numAmount > 0 && (
            <div className="rounded-lg border bg-muted/50 p-3 space-y-2 text-sm">
              <p className="font-medium text-foreground">Simulação de rendimento</p>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Em 6 meses:</span>
                  <span className="font-medium text-green-600">+{formatBrl(yield6m)} USDC</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Em 1 ano:</span>
                  <span className="font-medium text-green-600">+{formatBrl(yield1y)} USDC</span>
                </div>
                <div className="flex justify-between border-t pt-1">
                  <span className="text-muted-foreground">Em 1 ano (total):</span>
                  <span className="font-semibold">{formatBrl(total1y)} USDC</span>
                </div>
                {rate && (
                  <p className="text-xs text-muted-foreground pt-1">
                    Equivalente a aproximadamente R$ {formatBrl(total1y * rate)} em 1 ano
                  </p>
                )}
              </div>
              <p className="text-xs text-muted-foreground/70 italic">
                Simulação baseada no rendimento estimado de 5% ao ano. Rendimentos passados não garantem resultados futuros.
              </p>
            </div>
          )}

          {isLoadingQuote && numAmount > 0 && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Buscando cotação...
            </div>
          )}

          {quote && (
            <div className="rounded-lg border bg-muted/50 p-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Você receberá (estimado)</span>
                <span className="font-medium">{quote.outputAmount.toFixed(4)} USDY</span>
              </div>
              {rate && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Equivalente em reais</span>
                  <span className="font-medium">≈ R$ {(quote.outputAmount * rate).toFixed(2)}</span>
                </div>
              )}
              {quote.priceImpact > 0.01 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Impacto no preço</span>
                  <span className="font-medium">{quote.priceImpact.toFixed(2)}%</span>
                </div>
              )}
            </div>
          )}

          {quoteError && (
            <p className="text-sm text-destructive">{quoteError}</p>
          )}

          <div className="flex items-start gap-2 rounded-lg bg-muted/30 p-3">
            <Info className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
            <p className="text-xs text-muted-foreground">
              Você receberá USDY — seu comprovante digital de investimento em títulos do governo americano.
            </p>
          </div>

          <Button
            onClick={handleConfirm}
            disabled={!quote || isExecuting || isLoadingQuote || numAmount <= 0}
            className="w-full"
          >
            {isExecuting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Processando...
              </>
            ) : (
              'Confirmar investimento'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
