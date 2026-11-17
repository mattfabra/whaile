import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/responsive-dialog';
import { Input } from '@/components/ui/input';
import { SlideToConfirm } from '@/components/common/SlideToConfirm';
import { toast } from 'sonner';
import type { UseRwaProduct } from '@/hooks/rwa/useKaminoUsdc';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { emitOperationReceipt } from "@/utils/operationReceipt";
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { Button } from '@/components/ui/button';
import { availableUsdc, canInvestUsdc } from './investBalance';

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
  const { tokens, isConnected, isBalanceReady, isLoadingBalance } = useUnifiedWallet();
  const balance = availableUsdc(tokens);
  const balanceReady = isConnected && isBalanceReady && !isLoadingBalance;
  const n = parseFloat(amount) || 0;
  const sufficient = canInvestUsdc(n, balance, balanceReady);
  const insufficient = balanceReady && (balance <= 0 || n > balance);

  useEffect(() => {
    if (!open) { setAmount(''); setBusy(false); return; }
    if (defaultAmount && defaultAmount > 0) setAmount(String(defaultAmount));
  }, [open, defaultAmount]);

  const onConfirm = async () => {
    const n = parseFloat(amount);
    if (busy || !canInvestUsdc(n, balance, balanceReady)) return;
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
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>{balanceReady ? `Disponível na carteira: ${balance.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} USDC` : 'Conferindo saldo de USDC...'}</span>
              <Button type="button" variant="ghost" size="sm" className="h-auto shrink-0 p-0 text-xs text-primary" disabled={busy || !balanceReady || balance <= 0} onClick={() => setAmount(String(balance))}>Usar máximo</Button>
            </div>
            {insufficient && <p role="alert" className="text-xs text-destructive">Saldo insuficiente de USDC para investir.</p>}
            {n > 0 && rate && (
              <p className="text-xs text-muted-foreground">
                ≈ R$ {(n * rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            )}
          </div>
          <SlideToConfirm label="Deslize para investir" onConfirm={onConfirm} disabled={busy || !sufficient} loading={busy} />
        </div>
      </DialogContent>
    </Dialog>
  );
};
