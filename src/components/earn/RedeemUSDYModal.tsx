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
import { toast } from 'sonner';
import { Loader2, CheckCircle2, Info } from 'lucide-react';

interface RedeemUSDYModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  balance: number;
  onSuccess?: () => void;
}

export const RedeemUSDYModal = ({ open, onOpenChange, balance, onSuccess }: RedeemUSDYModalProps) => {
  const [amount, setAmount] = useState('');
  const [success, setSuccess] = useState(false);
  const { address } = useUnifiedWallet();
  const { quote, isLoadingQuote, isExecuting, quoteError, fetchQuote, executeSwap, clearQuote } = useJupiterSwap();
  const { rate } = useUsdBrlRate();

  const numAmount = parseFloat(amount) || 0;

  useEffect(() => {
    if (numAmount > 0 && open) {
      fetchQuote('USDY', 'USDC', numAmount);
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

  const handleMax = () => {
    setAmount(balance.toString());
  };

  const handleConfirm = async () => {
    if (!address || !quote) return;

    const result = await executeSwap();

    if (result.success) {
      setSuccess(true);
      toast.success('Resgate realizado com sucesso!');
      onSuccess?.();
    } else {
      toast.error(result.error || 'Erro ao realizar resgate');
    }
  };

  if (success) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Resgate realizado!</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
            <p className="text-sm text-muted-foreground">
              Seu resgate foi processado com sucesso. O USDC já está na sua carteira.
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
          <DialogTitle>Resgatar investimento</DialogTitle>
          <DialogDescription>
            Converta seu investimento de volta para USDC. Saldo disponível: {balance.toFixed(4)} USDY
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Quantidade a resgatar</label>
            <div className="flex gap-2">
              <Input
                type="number"
                min="0"
                max={balance}
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={isExecuting}
              />
              <Button variant="outline" size="sm" onClick={handleMax} disabled={isExecuting}>
                Máximo
              </Button>
            </div>
            {numAmount > 0 && rate && (
              <p className="text-xs text-muted-foreground">
                ≈ R$ {(numAmount * rate).toFixed(2)}
              </p>
            )}
          </div>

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
                <span className="font-medium">{quote.outputAmount.toFixed(4)} USDC</span>
              </div>
              {rate && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Equivalente em reais</span>
                  <span className="font-medium">≈ R$ {(quote.outputAmount * rate).toFixed(2)}</span>
                </div>
              )}
            </div>
          )}

          {quoteError && (
            <p className="text-sm text-destructive">{quoteError}</p>
          )}

          <Button
            onClick={handleConfirm}
            disabled={!quote || isExecuting || isLoadingQuote || numAmount <= 0 || numAmount > balance}
            className="w-full"
          >
            {isExecuting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Processando...
              </>
            ) : (
              'Confirmar resgate'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
