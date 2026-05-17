import { useKaminoUsdc } from '@/hooks/rwa/useKaminoUsdc';
import { useMapleSyrup } from '@/hooks/rwa/useMapleSyrup';
import { useProtectedRwa } from '@/hooks/rwa/useProtectedRwa';
import { RwaCard } from './RwaCard';

export const RwaSection = () => {
  const kamino = useKaminoUsdc();
  const maple = useMapleSyrup();
  const protectedRwa = useProtectedRwa();

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-1">Renda Real</h2>
        <p className="text-muted-foreground">Invista em ativos reais e receba rendimento estável.</p>
      </div>

      <RwaCard
        emoji="💵"
        title="Dólar Rendendo"
        description="Seu dinheiro emprestado para traders profissionais via Kamino e gerando rendimento em dólar todos os dias."
        apyText="~10% a.a."
        profile="Moderado"
        product={kamino}
      />

      <RwaCard
        emoji="🇺🇸"
        title="Renda Fixa Americana"
        description="Seu dinheiro aplicado em syrupUSDC da Maple Finance — exposição a crédito privado em dólar com rendimento estável."
        apyText="~8% a.a."
        profile="Estável"
        product={maple}
      />

      <RwaCard
        emoji="🛡️"
        title="Investimento Protegido"
        description="70% protegido em Kamino USDC + 30% rentabilizado via Maple syrupUSDC. Equilíbrio entre proteção e rendimento."
        apyText="~12% a.a."
        profile="Misto"
        product={protectedRwa}
      />
    </div>
  );
};
