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
import { useLanguage } from '@/contexts/LanguageContext';
import { fillMessage, uiT, uiTf } from '@/lib/i18n/messages';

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
  const { t } = useLanguage();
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
          setTimeout(() => rej(new Error(uiT('rwa.timeout'))), TIMEOUT_MS),
        ),
      ]);
      if (res.success) {
        emitOperationReceipt({ kind: 'renda_real', title: uiTf('rwa.investConfirmed', title), sent: `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, txSignature: (res as any).txSignature });
        onOpenChange(false);
      } else {
        toast.error(res.error || uiT('rwa.investFail'));
        onOpenChange(false);
      }
    } catch (e: any) {
      toast.error(e?.message || uiT('rwa.investFail'));
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{fillMessage(t('rwa.investIn'), title)}</DialogTitle>
          <DialogDescription>{t('rwa.applyUsdcDesc')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('rwa.amountUsdc')}</label>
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
              <span>{balanceReady ? fillMessage(t('rwa.availableWalletUsdc'), balance.toLocaleString('pt-BR', { maximumFractionDigits: 6 })) : t('rwa.checkingUsdc')}</span>
              <Button type="button" variant="ghost" size="sm" className="h-auto shrink-0 p-0 text-xs text-primary" disabled={busy || !balanceReady || balance <= 0} onClick={() => setAmount(String(balance))}>{t('common.useMax')}</Button>
            </div>
            {insufficient && <p role="alert" className="text-xs text-destructive">{t('rwa.insufficientUsdcInvest')}</p>}
            {n > 0 && rate && (
              <p className="text-xs text-muted-foreground">
                ≈ R$ {(n * rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            )}
          </div>
          <SlideToConfirm label={t('rwa.slideInvest')} onConfirm={onConfirm} disabled={busy || !sufficient} loading={busy} />
        </div>
      </DialogContent>
    </Dialog>
  );
};
