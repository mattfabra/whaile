import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrendingUp, Leaf } from "lucide-react";
import { useCredixLending } from "@/hooks/useCredixLending";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { GenericInvestModal } from "./GenericInvestModal";
import { GenericRedeemModal } from "./GenericRedeemModal";

export const CredixCard = () => {
  const [investOpen, setInvestOpen] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState(false);
  const { balance, deposit, withdraw, refetch } = useCredixLending();
  const { rate } = useUsdBrlRate();

  const yield6m = balance * 0.065;
  const yield1y = balance * 0.13;

  return (
    <>
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h4 className="font-semibold">Energia que Rende</h4>
            <Leaf className="h-4 w-4 text-green-500" />
          </div>
          <Badge className="bg-green-500/15 text-green-600 border-green-500/30 hover:bg-green-500/20">
            <TrendingUp className="h-3 w-3 mr-1" />Ativo
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Seu dinheiro financia energia solar no Brasil e América Latina. Rende em dólar e faz bem pro planeta.
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">Moderado</span></div>
          <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">~12-15% a.a.</span></div>
          <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">Mensal</span></div>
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
        title="Investir em Energia Sustentável"
        description="Financie energia solar no Brasil e América Latina. Rendimento estimado de 13% ao ano."
        apyPercent={13}
        infoText="Seu investimento financia projetos de energia solar. Rende em dólar e contribui para um futuro sustentável."
        successText="Investimento realizado com sucesso! Seu dinheiro já está financiando energia solar."
        deposit={deposit}
      />
      <GenericRedeemModal open={redeemOpen} onOpenChange={setRedeemOpen} balance={balance} onSuccess={refetch} withdraw={withdraw} />
    </>
  );
};
