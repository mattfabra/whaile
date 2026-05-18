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

const _orig_export = true;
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
}

export const RwaCard = ({
  emoji, title, description, apyText, profile, product,
  investOpen: investOpenProp, onInvestOpenChange,
  redeemOpen: redeemOpenProp, onRedeemOpenChange,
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
      <div className="flex items-center gap-2">
        <span className="text-lg">{emoji}</span>
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">{title}</h4>
          <Badge className="bg-green-500/15 text-green-600 border-green-500/30 hover:bg-green-500/20">
            <TrendingUp className="h-3 w-3 mr-1" />Ativo
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">{profile}</span></div>
          <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">{apyText}</span></div>
          <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">Diária</span></div>
          <div><span className="text-muted-foreground">Moeda:</span> <span className="font-medium">Dólar (USDC)</span></div>
        </div>

        {balance > 0 && (
          <div className="rounded-lg border bg-muted/50 p-3 text-sm">
            <span className="text-muted-foreground">Seu investimento: </span>
            <span className="font-semibold">{fmt(balance)} USDC</span>
            {rate && (
              <span className="text-muted-foreground"> (~R$ {(balance * rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})</span>
            )}
          </div>
        )}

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

      <RwaInvestModal open={investOpen} onOpenChange={setInvestOpen} title={title} product={product} />
      <RwaRedeemModal open={redeemOpen} onOpenChange={setRedeemOpen} title={title} balance={balance} product={product} />
    </div>
  );
};
