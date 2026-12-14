import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/responsive-dialog';
import { Banknote, Info } from 'lucide-react';
import { PixBridgePanel } from '@/components/onramp/PixBridgePanel';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { intlLocale } from '@/lib/i18n/messages';

interface WithdrawFundsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultToken?: 'SOL' | 'USDC' | 'USDT';
}

export const WithdrawFundsModal: React.FC<WithdrawFundsModalProps> = ({ open, onOpenChange }) => {
  const { walletAddress, solBalance, tokens, isBalanceReady } = useUnifiedWallet();
  const { locale, t } = useLanguage();
  const numberLocale = intlLocale(locale);
  const usdcBalance = tokens.reduce(
    (sum, asset) => (asset.mint === 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' ? sum + asset.amount : sum),
    0,
  );
  const balanceLabel = (amount: number, decimals: number) =>
    !walletAddress
      ? t("wallet.notConnected")
      : !isBalanceReady
        ? t("common.loading")
        : amount.toLocaleString(numberLocale, { maximumFractionDigits: decimals });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md sm:max-h-[90dvh] sm:overflow-y-auto overscroll-contain [&>div:last-child]:gap-4">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-primary" />
            {t("funds.withdrawBrl")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t("funds.withdrawDesc")}
          </DialogDescription>
        </DialogHeader>

        <section aria-label={t("funds.availableBalance")} className="space-y-2 py-3">
          <h3 className="text-sm font-semibold">{t("funds.availableBalance")}</h3>
          <dl className="divide-y divide-border text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-muted-foreground">SOL</dt>
              <dd className="whitespace-nowrap tabular-nums" data-testid="funds-sol-balance">
                {balanceLabel(solBalance, 9)}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-muted-foreground">USDC</dt>
              <dd className="whitespace-nowrap tabular-nums" data-testid="funds-usdc-balance">
                {balanceLabel(usdcBalance, 6)}
              </dd>
            </div>
          </dl>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t("funds.freeAssetsNote")}
          </p>
        </section>

        <section aria-label={t("funds.convertOutside")} className="space-y-3 border-t border-border py-4">
          <h3 className="text-sm font-semibold">{t("funds.convertOutside")}</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t("funds.convertOutsideBody")}
          </p>
          <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-muted-foreground">
            <li>
              {t("funds.convertStep1a")}{' '}
              <strong className="text-foreground">{t("funds.convertStep1b")}</strong>.
            </li>
            <li>{t("funds.convertStep2")}</li>
            <li>{t("funds.convertStep3")}</li>
          </ol>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t("funds.convertWarn")}
          </p>
        </section>

        <section aria-label={t("funds.pixDirectAria")} className="space-y-3 border-t border-border pt-4">
          <div role="note" className="flex items-start gap-2 rounded-md bg-muted/40 p-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-xs leading-relaxed text-muted-foreground">{t("funds.pixDirectNote")}</p>
          </div>
          <PixBridgePanel walletAddress={walletAddress} mode="offramp" />
        </section>
      </DialogContent>
    </Dialog>
  );
};
