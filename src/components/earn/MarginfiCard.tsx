import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrendingUp } from "lucide-react";
import { useMarginfiLending } from "@/hooks/useMarginfiLending";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { GenericInvestModal } from "./GenericInvestModal";
import { GenericRedeemModal } from "./GenericRedeemModal";

export const MarginfiCard = () => {
  const [investOpen, setInvestOpen] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState(false);
  const { balance, deposit, withdraw, refetch } = useMarginfiLending();
  const { rate } = useUsdBrlRate();

  const yield6m = balance * 0.05;
  const yield1y = balance * 0.10;

  return (
    <>
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">Renda Inteligente em Dólar</h4>
          <Badge className="bg-green-500/15 text-green-600 border-green-500/30 hover:bg-green-500/20">
            <TrendingUp className="h-3 w-3 mr-1" />Ativo
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Rendimento diário em dólar com risco controlado. Seu dinheiro trabalha de forma inteligente no mercado americano.
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">Moderado</span></div>
          <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">~8-12% a.a.</span></div>
          <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">Diária</span></div>
          <div><span className="text-muted-foreground">Moeda:</span> <span className="font-medium">Dólar (USDC)</span></div>
        </div>

        {balance > 0 && (
          <div className="rounded-lg border bg-muted/50 p-3 space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Seu investimento:</span>{" "}
              <span className="font-semibold">{balance.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} USDC</span>
              {rate && (
                <span className="text-muted-foreground"> (~R$ {(balance * rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})</span>
              )}
            </div>
            <div className="border-t pt-2 space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento em 6 meses:</span>
                <span className="font-medium text-green-600">+{yield6m.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} USDC</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento em 1 ano:</span>
                <span className="font-medium text-green-600">+{yield1y.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} USDC</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button onClick={() => setInvestOpen(true)} className="flex-1">Investir agora</Button>
          {balance > 0 && (
            <Button variant="outline" onClick={() => setRedeemOpen(true)} className="flex-1">Resgatar</Button>
          )}
        </div>
      </Card>

      <GenericInvestModal
        open={investOpen} onOpenChange={setInvestOpen} onSuccess={refetch}
        title="Investir em Renda Inteligente"
        description="Rendimento diário em dólar com risco controlado. Rendimento estimado de 10% ao ano."
        apyPercent={10}
        infoText="Seu investimento é aplicado de forma inteligente no mercado americano. O rendimento é creditado diariamente."
        successText="Investimento realizado com sucesso! Seu dinheiro já está rendendo em dólar."
        deposit={deposit}
      />
      <GenericRedeemModal open={redeemOpen} onOpenChange={setRedeemOpen} balance={balance} onSuccess={refetch} withdraw={withdraw} />
    </>
  );
};
