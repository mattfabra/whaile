import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrendingUp, Loader2 } from 'lucide-react';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import type { UseRwaProduct } from '@/hooks/rwa/useKaminoUsdc';
import { RwaInvestModal } from './RwaInvestModal';
import { RwaRedeemModal } from './RwaRedeemModal';

export interface RwaCardProps {
  emoji: string;
  title: string;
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
  emoji, title, description, apyText, profile, product,
  investOpen: investOpenProp, onInvestOpenChange,
  redeemOpen: redeemOpenProp, onRedeemOpenChange,
  defaultInvestAmount,
}: RwaCardProps) => {
  const [investOpenLocal, setInvestOpenLocal] = useState(false);
  const [redeemOpenLocal, setRedeemOpenLocal] = useState(false);
  const investOpen = investOpenProp ?? investOpenLocal;
  const setInvestOpen = onInvestOpenChange ?? setInvestOpenLocal;
  const redeemOpen = redeemOpenProp ?? redeemOpenLocal;
  const setRedeemOpen = onRedeemOpenChange ?? setRedeemOpenLocal;
  const { rate } = useUsdBrlRate();
  const { balance, status } = product;

  const fmt = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  const busy = status === 'depositing' || status === 'withdrawing';

  return (
    <div className="space-y-3">
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">{title}</h4>
          {balance > 0 && (
            <Badge variant="secondary" className="font-normal">Ativo</Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
        <dl className="text-sm divide-y divide-border/60">
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">Perfil</dt>
            <dd className="font-medium">{profile}</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">Rendimento</dt>
            <dd className="font-medium">{apyText}</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">Frequência</dt>
            <dd className="font-medium">Diária</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-muted-foreground">Moeda</dt>
            <dd className="font-medium">Dólar (USDC)</dd>
          </div>
          {balance > 0 && (
            <div className="flex items-center justify-between py-1.5">
              <dt className="text-muted-foreground">Seu investimento</dt>
              <dd className="font-semibold">
                {fmt(balance)} USDC
                {rate && (
                  <span className="text-muted-foreground font-normal"> (~R$ {(balance * rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})</span>
                )}
              </dd>
            </div>
          )}
        </dl>


        <div className="flex gap-2">
          <Button onClick={() => setInvestOpen(true)} className="flex-1" disabled={busy}>
            {status === 'depositing' ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Processando...</> : 'Investir agora'}
          </Button>
          {balance > 0 && (
            <Button variant="outline" onClick={() => setRedeemOpen(true)} className="flex-1" disabled={busy}>
              {status === 'withdrawing' ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Resgatando...</> : 'Resgatar'}
            </Button>
          )}
        </div>
      </Card>

      <RwaInvestModal open={investOpen} onOpenChange={setInvestOpen} title={title} product={product} defaultAmount={defaultInvestAmount} />
      <RwaRedeemModal open={redeemOpen} onOpenChange={setRedeemOpen} title={title} balance={balance} product={product} />
    </div>
  );
};
