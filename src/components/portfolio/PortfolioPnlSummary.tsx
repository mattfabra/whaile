import { useSyncExternalStore } from 'react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { readPortfolioPnl, subscribePortfolioPnl } from '@/services/alfred/portfolioPnl';
import { useLanguage } from '@/contexts/LanguageContext';
import { intlLocale } from '@/lib/i18n/messages';

export function PortfolioPnlSummary() {
  const { walletAddress } = useUnifiedWallet();
  const { locale, t } = useLanguage();
  const numberLocale = intlLocale(locale);
  const pnl = useSyncExternalStore(subscribePortfolioPnl, () => readPortfolioPnl(walletAddress), () => null);
  const available = pnl?.totalBrl != null && pnl.totalPct != null;
  return <div className="space-y-1 text-sm" aria-label={t("portfolio.pnlAria")}>
    <p className="text-muted-foreground">{pnl?.usesReference ? t("portfolio.pnlSinceRef") : t("portfolio.pnlUnrealized")}</p>
    {available ? <p className={pnl.totalBrl >= 0 ? 'text-success' : 'text-destructive'}>
      {pnl.totalBrl.toLocaleString(numberLocale, { style: 'currency', currency: 'BRL' })} ({pnl.totalPct.toLocaleString(numberLocale, { maximumFractionDigits: 2 })}%)
    </p> : <p className="text-muted-foreground">{t("portfolio.pnlUnavailable")}</p>}
    {available && pnl?.usesReference && <p className="text-xs text-muted-foreground">{t("portfolio.pnlRefNote")}{pnl.referenceAt ? ` ${t("portfolio.pnlRefOn")} ${new Date(pnl.referenceAt).toLocaleDateString(numberLocale)}` : ''}. {t("portfolio.pnlRefDisclaimer")}</p>}
  </div>;
}
