import { useEffect, useState } from 'react';
import { useOndoUsdyDR } from '@/hooks/rwa/useOndoUsdyDR';
import { useKaminoUsdc } from '@/hooks/rwa/useKaminoUsdc';
import { useMapleSyrup } from '@/hooks/rwa/useMapleSyrup';
import { useProtectedRwa } from '@/hooks/rwa/useProtectedRwa';
import { usePaxgGold } from '@/hooks/rwa/usePaxgGold';
import { RwaCard } from './RwaCard';

type ProductKey = 'kamino' | 'maple' | 'protected' | 'gold';
type AlfredRwaEvent = CustomEvent<{ product: ProductKey; action: 'invest' | 'withdraw'; amountUsdc?: number }>;

export const RwaSection = () => {
  const kamino = useOndoUsdyDR();
  const maple = useMapleSyrup();
  const protectedRwa = useProtectedRwa();
  const gold = usePaxgGold();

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
      if (!product) return;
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
        <h2 className="text-2xl font-bold mb-1">Renda Real</h2>
        <p className="text-muted-foreground">Invista em ativos reais e receba rendimento estável.</p>
      </div>

      <RwaCard
        emoji="💵"
        title="Dólar Rendendo"
        description="Seu dinheiro em USDY da Ondo — dólar tokenizado lastreado em títulos do Tesouro dos Estados Unidos, com rendimento diário em dólar."
        apyText="~4,5% a.a."
        profile="Estável"
        product={kamino}
        investOpen={openState.kamino.invest}
        onInvestOpenChange={(v) => setOpen('kamino', 'invest', v)}
        redeemOpen={openState.kamino.redeem}
        onRedeemOpenChange={(v) => setOpen('kamino', 'redeem', v)}
        defaultInvestAmount={openState.kamino.amount}
      />

      <RwaCard
        emoji="🇺🇸"
        title="Renda Fixa Americana"
        description="Seu dinheiro aplicado em syrupUSDC da Maple Finance — exposição a crédito privado em dólar com rendimento estável."
        apyText="~8% a.a."
        profile="Estável"
        product={maple}
        investOpen={openState.maple.invest}
        onInvestOpenChange={(v) => setOpen('maple', 'invest', v)}
        redeemOpen={openState.maple.redeem}
        onRedeemOpenChange={(v) => setOpen('maple', 'redeem', v)}
        defaultInvestAmount={openState.maple.amount}
      />

      <RwaCard
        emoji="🥇"
        title="Ouro Digital"
        description="Seu dinheiro em PAXG da Paxos — cada token é lastreado por 1 onça de ouro físico custodiada em cofres em Londres (LBMA). Você ganha se o preço do ouro subir em dólar."
        apyText="Variação do ouro"
        profile="Reserva de valor"
        product={gold}
        investOpen={openState.gold.invest}
        onInvestOpenChange={(v) => setOpen('gold', 'invest', v)}
        redeemOpen={openState.gold.redeem}
        onRedeemOpenChange={(v) => setOpen('gold', 'redeem', v)}
        defaultInvestAmount={openState.gold.amount}
      />

      <RwaCard
        emoji="🛡️"
        title="Investimento Protegido"
        description="70% protegido em Kamino USDC + 30% rentabilizado via Maple syrupUSDC. Equilíbrio entre proteção e rendimento."
        apyText="~15% a.a."
        profile="Misto"
        product={protectedRwa}
        investOpen={openState.protected.invest}
        onInvestOpenChange={(v) => setOpen('protected', 'invest', v)}
        redeemOpen={openState.protected.redeem}
        onRedeemOpenChange={(v) => setOpen('protected', 'redeem', v)}
        defaultInvestAmount={openState.protected.amount}
      />
    </div>
  );
};
