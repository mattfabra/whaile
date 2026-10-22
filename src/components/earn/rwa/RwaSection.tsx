import { useEffect, useState } from 'react';
import { useOndoUsdyDR } from '@/hooks/rwa/useOndoUsdyDR';
import { useKaminoUsdc } from '@/hooks/rwa/useKaminoUsdc';
import { useMapleSyrup } from '@/hooks/rwa/useMapleSyrup';
import { useProtectedRwa } from '@/hooks/rwa/useProtectedRwa';
import { usePaxgGold } from '@/hooks/rwa/usePaxgGold';
import { useLiveApyRates } from '@/hooks/useLiveApyRates';
import { RwaCard } from './RwaCard';
import { Card } from '@/components/ui/card';
import { Landmark } from 'lucide-react';
import { JupiterEarnCard } from './JupiterEarnCard';

type ProductKey = 'kamino' | 'maple' | 'protected' | 'gold';
type AlfredRwaEvent = CustomEvent<{ product: ProductKey; action: 'invest' | 'withdraw'; amountUsdc?: number }>;

export const RwaSection = () => {
  const kamino = useOndoUsdyDR();
  const maple = useMapleSyrup();
  const protectedRwa = useProtectedRwa();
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
        <h2 className="text-2xl font-bold">Renda Real</h2>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <div className="p-5 flex items-start gap-3">
          <Landmark className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
          <p className="text-sm text-muted-foreground leading-relaxed">
            Encontre títulos do Tesouro americano, crédito privado em dólar e ouro digital,
            além de fornecimento de USDC para rendimento DeFi no Jupiter Lend.
            Cada produto tem riscos próprios. Retiradas dependem das condições e da liquidez do protocolo.
          </p>
        </div>
      </Card>


      <JupiterEarnCard />

      <RwaCard
        title="Dólar Rendendo"
        description="Seu dinheiro em USDY da Ondo, dólar tokenizado lastreado em títulos do Tesouro dos Estados Unidos, com rendimento diário em dólar."
        apyText={`~${fmt(liveApy.rwa.ondoUsdy)}% a.a.`}
        profile="Estável"
        product={kamino}
        investOpen={openState.kamino.invest}
        onInvestOpenChange={(v) => setOpen('kamino', 'invest', v)}
        redeemOpen={openState.kamino.redeem}
        onRedeemOpenChange={(v) => setOpen('kamino', 'redeem', v)}
        defaultInvestAmount={openState.kamino.amount}
      />

      <RwaCard
        title="Crédito Privado Americano"
        description="Seu dinheiro aplicado em syrupUSDC da Maple Finance, crédito privado em dólar, emprestado a instituições com rendimento estável."
        apyText={`~${fmt(liveApy.rwa.mapleSyrup)}% a.a.`}
        profile="Estável"
        product={maple}
        investOpen={openState.maple.invest}
        onInvestOpenChange={(v) => setOpen('maple', 'invest', v)}
        redeemOpen={openState.maple.redeem}
        onRedeemOpenChange={(v) => setOpen('maple', 'redeem', v)}
        defaultInvestAmount={openState.maple.amount}
      />

      <RwaCard
        title="Ouro Digital"
        description="Seu dinheiro em PAXG da Paxos, cada token é lastreado por 1 onça de ouro físico. Você ganha se o preço do ouro subir em dólar."
        apyText="Variação do ouro"
        profile="Reserva de valor"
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
