import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { UseRwaProduct } from '@/hooks/rwa/useKaminoUsdc';
import { emitOperationReceipt } from "@/utils/operationReceipt";

const TIMEOUT_MS = 90_000;

export const RwaRedeemModal = ({
  open,
  onOpenChange,
  title,
  balance,
  product,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  balance: number;
  product: UseRwaProduct;
}) => {
  const [busy, setBusy] = useState(false);

  const onConfirm = async () => {
    setBusy(true);
    try {
      const res = await Promise.race([
        product.withdraw(),
        new Promise<{ success: false; error: string }>((_, rej) =>
          setTimeout(() => rej(new Error('Tempo esgotado. Tente novamente.')), TIMEOUT_MS),
        ),
      ]);
      if (res.success) {
        emitOperationReceipt({ kind: 'renda_real_resgate', title: `Resgate de ${title} confirmado`, txSignature: (res as any).txSignature });
      } else {
        toast.error(res.error || 'Falha no resgate');
      }
    } catch (e: any) {
      toast.error(e?.message || 'Falha no resgate');
    } finally {
      setBusy(false);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Resgatar {title}</DialogTitle>
          <DialogDescription>
            Você vai resgatar 100% da sua posição (~{balance.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} USDC).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <Button onClick={onConfirm} disabled={busy} className="w-full" variant="destructive">
            {busy ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Resgatando...</> : 'Confirmar resgate'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
