import { SlideToConfirm } from '@/components/common/SlideToConfirm';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/responsive-dialog';
import { toast } from 'sonner';
import type { UseRwaProduct } from '@/hooks/rwa/useKaminoUsdc';
import { emitOperationReceipt } from "@/utils/operationReceipt";
import { useLanguage } from '@/contexts/LanguageContext';
import { fillMessage, uiT, uiTf } from '@/lib/i18n/messages';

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
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  const onConfirm = async () => {
    setBusy(true);
    try {
      const res = await Promise.race([
        product.withdraw(),
        new Promise<{ success: false; error: string }>((_, rej) =>
          setTimeout(() => rej(new Error(uiT('rwa.timeout'))), TIMEOUT_MS),
        ),
      ]);
      if (res.success) {
        emitOperationReceipt({ kind: 'renda_real_resgate', title: uiTf('rwa.redeemConfirmed', title), txSignature: (res as any).txSignature });
      } else {
        toast.error(res.error || uiT('rwa.redeemFail'));
      }
    } catch (e: any) {
      toast.error(e?.message || uiT('rwa.redeemFail'));
    } finally {
      setBusy(false);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{fillMessage(t('rwa.redeemTitle'), title)}</DialogTitle>
          <DialogDescription>
            {fillMessage(
              t('rwa.redeemAllDesc'),
              balance.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 }),
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <SlideToConfirm label={t('rwa.slideRedeem')} onConfirm={onConfirm} disabled={busy} loading={busy} variant="destructive" />
        </div>
      </DialogContent>
    </Dialog>
  );
};
