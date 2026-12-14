import { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, Info } from 'lucide-react';
import { calculateYieldFee, sendWhaileFeeSOL, saveFeeToDB } from '@/services/solana/whaileFeeService';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { emitOperationReceipt } from "@/utils/operationReceipt";
import { useLanguage } from '@/contexts/LanguageContext';

interface GenericRedeemModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  balance: number;
  onSuccess?: () => void;
  withdraw: (amount: number) => Promise<{ success: boolean; error?: string }>;
  // Fee props
  feeFeature?: string; // e.g. "farming", "liquidez", "renda_real"
  originalInvestment?: number;
  feeToken?: string;
}

export const GenericRedeemModal = ({ open, onOpenChange, balance, onSuccess, withdraw, feeFeature, originalInvestment, feeToken }: GenericRedeemModalProps) => {
  const { t } = useLanguage();
  const [amount, setAmount] = useState('');
  const [success, setSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { rate } = useUsdBrlRate();
  const { walletAddress } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign();

  const numAmount = parseFloat(amount) || 0;

  // Calculate yield fee if applicable
  const yieldAmount = (originalInvestment !== undefined && numAmount > 0)
    ? Math.max(0, numAmount - (originalInvestment * (numAmount / balance)))
    : 0;
  const whaileFee = calculateYieldFee(yieldAmount);
  const token = feeToken || 'USDC';

  useEffect(() => { if (!open) { setAmount(''); setSuccess(false); } }, [open]);

  const handleMax = () => setAmount(balance.toString());

  const handleConfirm = async () => {
    if (numAmount <= 0 || numAmount > balance) return;
    setIsProcessing(true);

    // Best-effort fee collection
    if (feeFeature && walletAddress && whaileFee > 0) {
      try {
        const feeResult = await sendWhaileFeeSOL(
          walletAddress, whaileFee * 0.001,
          (tx) => signVersionedTx(tx, walletAddress)
        );
        const brlAmount = rate ? whaileFee * rate : 0;
        await saveFeeToDB(walletAddress, feeFeature, whaileFee, token, brlAmount, feeResult.txHash);
      } catch (e) {
        console.warn('[WhaileFee] Fee failed, continuing:', e);
      }
    }

    const result = await withdraw(numAmount);
    if (result.success) {
      setSuccess(true);
      emitOperationReceipt({ kind: 'renda_real_resgate', received: `${numAmount}`, txSignature: (result as any).txSignature });
      onSuccess?.();
    } else {
      toast.error(result.error || t('redeem.error'));
    }
    setIsProcessing(false);
  };

  if (success) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{t('redeem.successTitle')}</DialogTitle></DialogHeader>
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-success" />
            <p className="text-sm text-muted-foreground">{t('redeem.successBody')}</p>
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
          <DialogTitle>{t('redeem.title')}</DialogTitle>
          <DialogDescription>
            {t('redeem.availableBalance')} {balance.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} USDC
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('redeem.amountLabel')}</label>
            <div className="flex gap-2">
              <Input type="number" min="0" max={balance} step="0.01" placeholder="0.00"
                value={amount} onChange={(e) => setAmount(e.target.value)} disabled={isProcessing} />
              <Button variant="outline" size="sm" onClick={handleMax} disabled={isProcessing}>{t('common.max')}</Button>
            </div>
            {numAmount > 0 && rate && (
              <p className="text-xs text-muted-foreground">
                ≈ R$ {(numAmount * rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            )}
          </div>

          {/* Whaile Fee Display */}
          {feeFeature && whaileFee > 0 && numAmount > 0 && (
            <div className="flex items-center justify-between text-xs border-t border-border/50 pt-2">
              <span className="text-muted-foreground flex items-center gap-1">
                {t('redeem.whaileFeeYield')}
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger><Info className="h-3 w-3" /></TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs max-w-[200px]">{t('redeem.feeTip')}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </span>
              <span className="font-medium">
                {whaileFee.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 6 })} {token}
                {rate && <span className="text-muted-foreground ml-1">(≈ R$ {(whaileFee * rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})</span>}
              </span>
            </div>
          )}

          <Button onClick={handleConfirm} disabled={isProcessing || numAmount <= 0 || numAmount > balance} className="w-full">
            {isProcessing ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />{t('common.processing')}</> : t('redeem.confirm')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
