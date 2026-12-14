import { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, Info } from 'lucide-react';
import { emitOperationReceipt } from "@/utils/operationReceipt";
import { useLanguage } from '@/contexts/LanguageContext';
import { fillMessage } from '@/lib/i18n/messages';

interface GenericInvestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  title: string;
  description: string;
  apyPercent: number;
  infoText: string;
  successText: string;
  deposit: (amount: number) => Promise<{ success: boolean; error?: string }>;
}

export const GenericInvestModal = ({
  open, onOpenChange, onSuccess,
  title, description, apyPercent, infoText, successText, deposit,
}: GenericInvestModalProps) => {
  const { t } = useLanguage();
  const [amount, setAmount] = useState('');
  const [success, setSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { address } = useUnifiedWallet();
  const { rate } = useUsdBrlRate();

  const numAmount = parseFloat(amount) || 0;
  const formatBrl = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const yield6m = numAmount * (apyPercent / 100 / 2);
  const yield1y = numAmount * (apyPercent / 100);
  const total1y = numAmount + yield1y;

  useEffect(() => { if (!open) { setAmount(''); setSuccess(false); } }, [open]);

  const handleConfirm = async () => {
    if (numAmount <= 0) return;
    setIsProcessing(true);
    const result = await deposit(numAmount);
    if (result.success) {
      setSuccess(true);
      emitOperationReceipt({ kind: 'renda_real', sent: `R$ ${formatBrl(numAmount)}`, detail: `APY ~${apyPercent}%`, txSignature: (result as any).txSignature });
      onSuccess?.();
    } else {
      toast.error(result.error || t('invest.error'));
    }
    setIsProcessing(false);
  };

  if (!address) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <Info className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">{t('invest.connectToInvest')}</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (success) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{t('invest.successTitle')}</DialogTitle></DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-success" />
            <p className="text-sm text-muted-foreground">{successText}</p>
            <Button onClick={() => onOpenChange(false)} className="w-full">{t('common.close')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('invest.amountLabel')}</label>
            <Input type="number" min="0" step="0.01" placeholder="0.00"
              value={amount} onChange={(e) => setAmount(e.target.value)} disabled={isProcessing} />
            {numAmount > 0 && rate && (
              <p className="text-xs text-muted-foreground">≈ R$ {formatBrl(numAmount * rate)}</p>
            )}
          </div>

          {numAmount > 0 && (
            <div className="rounded-lg border bg-muted/50 p-3 space-y-2 text-sm">
              <p className="font-medium text-foreground">{t('invest.simTitle')}</p>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('invest.in6Months')}</span>
                  <span className="font-medium text-success">+{formatBrl(yield6m)} USDC</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('invest.in1Year')}</span>
                  <span className="font-medium text-success">+{formatBrl(yield1y)} USDC</span>
                </div>
                <div className="flex justify-between border-t pt-1">
                  <span className="text-muted-foreground">{t('invest.in1YearTotal')}</span>
                  <span className="font-semibold">{formatBrl(total1y)} USDC</span>
                </div>
                {rate && (
                  <p className="text-xs text-muted-foreground pt-1">
                    {fillMessage(t('invest.approxBrlYear'), formatBrl(total1y * rate))}
                  </p>
                )}
              </div>
              <p className="text-xs text-muted-foreground/70 italic">
                {fillMessage(t('invest.simDisclaimer'), apyPercent)}
              </p>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-lg bg-muted/30 p-3">
            <Info className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
            <p className="text-xs text-muted-foreground">{infoText}</p>
          </div>

          <Button onClick={handleConfirm} disabled={isProcessing || numAmount <= 0} className="w-full">
            {isProcessing ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />{t('common.processing')}</> : t('invest.confirm')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
