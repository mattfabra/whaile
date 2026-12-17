import { useEffect, useState } from 'react';
import { useOndoUsdyDR } from '@/hooks/rwa/useOndoUsdyDR';
import { useMapleSyrup } from '@/hooks/rwa/useMapleSyrup';
import { usePaxgGold } from '@/hooks/rwa/usePaxgGold';
import { useLiveApyRates } from '@/hooks/useLiveApyRates';
import { RwaCard } from './RwaCard';
import { Card } from '@/components/ui/card';
import { Landmark } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { intlLocale } from '@/lib/i18n/messages';

type ProductKey = 'kamino' | 'maple' | 'protected' | 'gold';
type AlfredRwaEvent = CustomEvent<{ product: ProductKey; action: 'invest' | 'withdraw'; amountUsdc?: number }>;

export const RwaSection = () => {
  const { t, locale } = useLanguage();
  const { getPriceBySymbol } = useCryptoPrices();
  // Variação observada do PAXG; sem leitura válida a linha mostra só ticker e emissor.
  const goldChange = Number(getPriceBySymbol('PAXG')?.change24h);
  const goldChangeText = Number.isFinite(goldChange) && goldChange !== 0
    ? `${goldChange > 0 ? '+' : ''}${goldChange.toLocaleString(intlLocale(locale), { maximumFractionDigits: 2 })}% ${t('rwa.change24h')}`
    : null;
  const kamino = useOndoUsdyDR();
  const maple = useMapleSyrup();
  const gold = usePaxgGold();
  const liveApy = useLiveApyRates();
  const fmt = (n: number) => n.toFixed(1).replace('.', ',');

  const [openState, setOpenState] = useState<Record<ProductKey, { invest: boolean; redeem: boolean; amount?: number }>>({
    kamino: { invest: false, redeem: false },
    maple: { invest: false, redeem: false },
    protected: { invest: false, redeem: false },
    gold: { invest: false, redeem: false },
  });

  useEffect(() => {
    const h = (e: Event) => {
      const ce = e as AlfredRwaEvent;
      const { product, action, amountUsdc } = ce.detail || ({} as any);
      if (!product || !['kamino', 'maple', 'protected', 'gold'].includes(product)) return;
      setOpenState((s) => ({
        ...s,
        [product]: {
          invest: action === 'invest',
          redeem: action === 'withdraw',
          amount: amountUsdc,
        },
      }));
    };
    window.addEventListener('alfred-open-rwa', h);
    const sp = new URLSearchParams(window.location.search);
    const product = sp.get('rwa') as ProductKey | null;
    const action = sp.get('action') as 'invest' | 'withdraw' | null;
    const amount = sp.get('amount');
    if (product && action && ['kamino', 'maple', 'protected', 'gold'].includes(product)) {
      setOpenState((s) => ({
        ...s,
        [product]: { invest: action === 'invest', redeem: action === 'withdraw', amount: amount ? Number(amount) : undefined },
      }));
    }
    return () => window.removeEventListener('alfred-open-rwa', h);
  }, []);

  const setOpen = (key: ProductKey, kind: 'invest' | 'redeem', v: boolean) =>
    setOpenState((s) => ({ ...s, [key]: { ...s[key], [kind]: v } }));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold">{t('rwa.sectionTitle')}</h2>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <div className="p-5 flex items-start gap-3">
          <Landmark className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
          <p className="text-sm text-muted-foreground leading-relaxed">
            {t('rwa.sectionIntro')}
          </p>
        </div>
      </Card>

      <RwaCard
        title={t('rwa.dollarYieldTitle')}
        subtitle={`USDY · Ondo · ~${fmt(liveApy.rwa.ondoUsdy)}% ${t('common.perYear')}`}
        description={t('rwa.dollarYieldDesc')}
        apyText={`~${fmt(liveApy.rwa.ondoUsdy)}% a.a.`}
        profile={t('rwa.stable')}
        product={kamino}
        investOpen={openState.kamino.invest}
        onInvestOpenChange={(v) => setOpen('kamino', 'invest', v)}
        redeemOpen={openState.kamino.redeem}
        onRedeemOpenChange={(v) => setOpen('kamino', 'redeem', v)}
        defaultInvestAmount={openState.kamino.amount}
      />

      <RwaCard
        title={t('rwa.mapleTitle')}
        subtitle={`syrupUSDC · Maple · ~${fmt(liveApy.rwa.mapleSyrup)}% ${t('common.perYear')}`}
        description={t('rwa.mapleDesc')}
        apyText={`~${fmt(liveApy.rwa.mapleSyrup)}% a.a.`}
        profile={t('rwa.stable')}
        product={maple}
        investOpen={openState.maple.invest}
        onInvestOpenChange={(v) => setOpen('maple', 'invest', v)}
        redeemOpen={openState.maple.redeem}
        onRedeemOpenChange={(v) => setOpen('maple', 'redeem', v)}
        defaultInvestAmount={openState.maple.amount}
      />

      <RwaCard
        title={t('rwa.goldTitle')}
        subtitle={['PAXG', 'Paxos', goldChangeText].filter(Boolean).join(' · ')}
        description={t('rwa.goldDesc')}
        apyText={t('rwa.goldApy')}
        profile={t('rwa.storeOfValue')}
        product={gold}
        investOpen={openState.gold.invest}
        onInvestOpenChange={(v) => setOpen('gold', 'invest', v)}
        redeemOpen={openState.gold.redeem}
        onRedeemOpenChange={(v) => setOpen('gold', 'redeem', v)}
        defaultInvestAmount={openState.gold.amount}
      />
    </div>
  );
};
