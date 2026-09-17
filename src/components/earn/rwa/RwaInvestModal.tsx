import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/responsive-dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { UseRwaProduct } from '@/hooks/rwa/useKaminoUsdc';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { emitOperationReceipt } from "@/utils/operationReceipt";
import { WalletBalanceHint } from '@/components/common/WalletBalanceHint';

const TIMEOUT_MS = 90_000;

export const RwaInvestModal = ({
  open,
  onOpenChange,
  title,
  product,
  defaultAmount,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  product: UseRwaProduct;
  defaultAmount?: number;
}) => {
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const { rate } = useUsdBrlRate();

  useEffect(() => {
    if (!open) { setAmount(''); setBusy(false); return; }
    if (defaultAmount && defaultAmount > 0) setAmount(String(defaultAmount));
  }, [open, defaultAmount]);

  const onConfirm = async () => {
    const n = parseFloat(amount);
    if (!n || n <= 0) return;
    setBusy(true);
    try {
      const res = await Promise.race([
        product.deposit(n),
        new Promise<{ success: false; error: string }>((_, rej) =>
          setTimeout(() => rej(new Error('Tempo esgotado. Tente novamente.')), TIMEOUT_MS),
        ),
      ]);
      if (res.success) {
        emitOperationReceipt({ kind: 'renda_real', title: `Investimento em ${title} confirmado`, sent: `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, txSignature: (res as any).txSignature });
        onOpenChange(false);
      } else {
        toast.error(res.error || 'Falha no investimento');
        onOpenChange(false);
      }
    } catch (e: any) {
      toast.error(e?.message || 'Falha no investimento');
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  };

  const n = parseFloat(amount) || 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Investir em {title}</DialogTitle>
          <DialogDescription>Informe quanto deseja aplicar em USDC.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Valor em USDC</label>
            <Input
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={busy}
            />
            <WalletBalanceHint symbol="USDC" onUseMax={(b) => setAmount(String(b))} />
            {n > 0 && rate && (
              <p className="text-xs text-muted-foreground">
                ≈ R$ {(n * rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            )}
          </div>
          <Button onClick={onConfirm} disabled={busy || n <= 0} className="w-full">
            {busy ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Processando...</> : 'Confirmar investimento'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
