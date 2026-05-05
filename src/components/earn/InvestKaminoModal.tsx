import { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useKaminoLending } from '@/hooks/useKaminoLending';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, Info } from 'lucide-react';

interface InvestKaminoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export const InvestKaminoModal = ({ open, onOpenChange, onSuccess }: InvestKaminoModalProps) => {
  const [amount, setAmount] = useState('');
  const [success, setSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { address } = useUnifiedWallet();
  const { deposit } = useKaminoLending();
  const { rate } = useUsdBrlRate();

  const numAmount = parseFloat(amount) || 0;

  const formatBrl = (value: number) =>
    value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const yield6m = numAmount * 0.0325;
  const yield1y = numAmount * 0.065;
  const total1y = numAmount + yield1y;

  useEffect(() => {
    if (!open) {
      setAmount('');
      setSuccess(false);
    }
  }, [open]);

  const handleConfirm = async () => {
    if (numAmount <= 0) return;
    setIsProcessing(true);

    const result = await deposit(numAmount);

    if (result.success) {
      setSuccess(true);
      toast.success('Investimento realizado com sucesso!');
      onSuccess?.();
    } else {
      toast.error(result.error || 'Erro ao realizar investimento');
    }

    setIsProcessing(false);
  };

  if (!address) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Investir em Dólar Rendendo</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <Info className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">Conecte sua carteira Whaile para investir</p>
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
              Investimento realizado com sucesso! Seu dinheiro já está rendendo em dólar.
            </p>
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
          <DialogTitle>Investir em Dólar Rendendo</DialogTitle>
          <DialogDescription>
            Seu dólar trabalhando com segurança, como uma poupança em dólar. Rendimento estimado de 5–8% ao ano.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Quantidade de USDC a investir</label>
            <Input
              type="number" min="0" step="0.01" placeholder="0.00"
              value={amount} onChange={(e) => setAmount(e.target.value)} disabled={isProcessing}
            />
            {numAmount > 0 && rate && (
              <p className="text-xs text-muted-foreground">≈ R$ {formatBrl(numAmount * rate)}</p>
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
                Simulação baseada no rendimento estimado de 6,5% ao ano. Rendimentos passados não garantem resultados futuros.
              </p>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-lg bg-muted/30 p-3">
            <Info className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
            <p className="text-xs text-muted-foreground">
              Seu investimento é aplicado em empréstimos para traders profissionais. O rendimento é creditado diariamente.
            </p>
          </div>

          <Button onClick={handleConfirm} disabled={isProcessing || numAmount <= 0} className="w-full">
            {isProcessing ? (
              <><Loader2 className="h-4 w-4 animate-spin mr-2" />Processando...</>
            ) : (
              'Confirmar investimento'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
