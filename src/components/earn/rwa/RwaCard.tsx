import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import type { UseRwaProduct } from '@/hooks/rwa/useKaminoUsdc';
import { RwaInvestModal } from './RwaInvestModal';
import { RwaRedeemModal } from './RwaRedeemModal';
import { useLanguage } from '@/contexts/LanguageContext';
import { intlLocale } from '@/lib/i18n/messages';

export interface RwaCardProps {
  title: string;
  /** Ticker · emissor · taxa ao vivo, shown under the title. */
  subtitle?: string;
  description: string;
  apyText: string;
  profile: string;
  product: UseRwaProduct;
  investOpen?: boolean;
  onInvestOpenChange?: (v: boolean) => void;
  redeemOpen?: boolean;
  onRedeemOpenChange?: (v: boolean) => void;
  defaultInvestAmount?: number;
}

export const RwaCard = ({
  title, subtitle, description, apyText, profile, product,
  investOpen: investOpenProp, onInvestOpenChange,
  redeemOpen: redeemOpenProp, onRedeemOpenChange,
  defaultInvestAmount,
}: RwaCardProps) => {
  const { locale, t } = useLanguage();
  const numberLocale = intlLocale(locale);
  const [investOpenLocal, setInvestOpenLocal] = useState(false);
  const [redeemOpenLocal, setRedeemOpenLocal] = useState(false);
  const investOpen = investOpenProp ?? investOpenLocal;
  const setInvestOpen = onInvestOpenChange ?? setInvestOpenLocal;
  const redeemOpen = redeemOpenProp ?? redeemOpenLocal;
  const setRedeemOpen = onRedeemOpenChange ?? setRedeemOpenLocal;
  const { rate } = useUsdBrlRate();
  const { balance, status } = product;

  const fmt = (v: number) => v.toLocaleString(numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  const busy = status === 'depositing' || status === 'withdrawing';

  return (
    <div className="space-y-3">
      <Card className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h4 className="font-semibold">{title}</h4>
            {subtitle && <p className="num mt-0.5 whitespace-normal text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {balance > 0 && (
            <Badge variant="secondary" className="font-normal">{t("common.active")}</Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
        <dl className="text-sm divide-y divide-border/60">
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">{t("common.profile")}</dt>
            <dd className="font-medium">{profile}</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">{t("common.yield")}</dt>
            <dd className="font-medium">{apyText}</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">{t("common.frequency")}</dt>
            <dd className="font-medium">{t("common.daily")}</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">{t("common.currency")}</dt>
            <dd className="font-medium">{t("lending.dollarUsdc")}</dd>
          </div>
          {balance > 0 && (
            <div className="flex items-center justify-between py-1.5">
              <dt className="text-muted-foreground">{t("rwa.yourInvestment")}</dt>
              <dd className="font-semibold">
                {fmt(balance)} USDC
                {rate && (
                  <span className="text-muted-foreground font-normal"> (~R$ {(balance * rate).toLocaleString(numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})</span>
                )}
              </dd>
            </div>
          )}
        </dl>


        <div className="flex gap-2">
          <Button onClick={() => setInvestOpen(true)} className="flex-1" disabled={busy}>
            {status === 'depositing' ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />{t("common.processing")}</> : t("common.investNow")}
          </Button>
          {balance > 0 && (
            <Button variant="outline" onClick={() => setRedeemOpen(true)} className="flex-1" disabled={busy}>
              {status === 'withdrawing' ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />{t("earn.redeeming")}</> : t("common.redeem")}
            </Button>
          )}
        </div>
      </Card>

      <RwaInvestModal open={investOpen} onOpenChange={setInvestOpen} title={title} product={product} defaultAmount={defaultInvestAmount} />
      <RwaRedeemModal open={redeemOpen} onOpenChange={setRedeemOpen} title={title} balance={balance} product={product} />
    </div>
  );
};
