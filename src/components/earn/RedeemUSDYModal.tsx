import { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useJupiterSwap } from '@/hooks/useJupiterSwap';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, Info } from 'lucide-react';
import { useWallets } from '@privy-io/react-auth';
import { calculateYieldFee, sendWhaileFeeSOL, saveFeeToDB } from '@/services/solana/whaileFeeService';
import { signVersionedTransaction } from '@/services/solana/signTransaction';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface RedeemUSDYModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  balance: number;
  onSuccess?: () => void;
  originalInvestment?: number;
}

export const RedeemUSDYModal = ({ open, onOpenChange, balance, onSuccess, originalInvestment }: RedeemUSDYModalProps) => {
  const [amount, setAmount] = useState('');
  const [success, setSuccess] = useState(false);
  const { address, walletAddress } = useUnifiedWallet();
  const { wallets } = useWallets();
  const { quote, isLoadingQuote, isExecuting, quoteError, fetchQuote, executeSwap, clearQuote } = useJupiterSwap();
  const { rate } = useUsdBrlRate();

  const numAmount = parseFloat(amount) || 0;

  // Calculate yield fee
  const yieldAmount = (originalInvestment !== undefined && numAmount > 0)
    ? Math.max(0, numAmount - (originalInvestment * (numAmount / balance)))
    : 0;
  const whaileFee = calculateYieldFee(yieldAmount);

  useEffect(() => {
    if (numAmount > 0 && open) {
      fetchQuote('USDY', 'USDC', numAmount);
    } else {
      clearQuote();
    }
  }, [numAmount, open]);

  useEffect(() => {
    if (!open) { setAmount(''); setSuccess(false); clearQuote(); }
  }, [open]);

  const handleMax = () => setAmount(balance.toString());

  const handleConfirm = async () => {
    if (!address || !quote) return;

    // Best-effort fee
    if (walletAddress && whaileFee > 0) {
      try {
        const feeResult = await sendWhaileFeeSOL(walletAddress, whaileFee * 0.001, signVersionedTransaction, wallets as any[]);
        const brlAmount = rate ? whaileFee * rate : 0;
        await saveFeeToDB(walletAddress, 'renda_real', whaileFee, 'USDY', brlAmount, feeResult.txHash);
      } catch (e) {
        console.warn('[WhaileFee] USDY fee failed, continuing:', e);
      }
    }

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
          <DialogHeader><DialogTitle>Resgate realizado!</DialogTitle></DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
            <p className="text-sm text-muted-foreground">Seu resgate foi processado com sucesso. O USDC já está na sua carteira.</p>
            <Button onClick={() => onOpenChange(false)} className="w-full">Fechar</Button>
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
              <Input type="number" min="0" max={balance} step="0.01" placeholder="0.00"
                value={amount} onChange={(e) => setAmount(e.target.value)} disabled={isExecuting} />
              <Button variant="outline" size="sm" onClick={handleMax} disabled={isExecuting}>Máximo</Button>
            </div>
            {numAmount > 0 && rate && (
              <p className="text-xs text-muted-foreground">≈ R$ {(numAmount * rate).toFixed(2)}</p>
            )}
          </div>

          {isLoadingQuote && numAmount > 0 && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />Buscando cotação...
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

          {/* Whaile Fee */}
          {whaileFee > 0 && numAmount > 0 && (
            <div className="flex items-center justify-between text-xs border-t border-border/50 pt-2">
              <span className="text-muted-foreground flex items-center gap-1">
                Taxa Whaile (5% sobre rendimento)
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger><Info className="h-3 w-3" /></TooltipTrigger>
                    <TooltipContent><p className="text-xs max-w-[200px]">Essa taxa mantém a plataforma funcionando e financia novas funcionalidades</p></TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </span>
              <span className="font-medium">
                {whaileFee.toLocaleString('pt-BR', { minimumFractionDigits: 4 })} USDY
                {rate && <span className="text-muted-foreground ml-1">(≈ R$ {(whaileFee * rate).toFixed(2)})</span>}
              </span>
            </div>
          )}

          {quoteError && <p className="text-sm text-destructive">{quoteError}</p>}

          <Button onClick={handleConfirm}
            disabled={!quote || isExecuting || isLoadingQuote || numAmount <= 0 || numAmount > balance}
            className="w-full">
            {isExecuting ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Processando...</> : 'Confirmar resgate'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
