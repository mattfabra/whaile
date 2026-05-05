import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrendingUp } from "lucide-react";
import { useMapleLending } from "@/hooks/useMapleLending";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { GenericInvestModal } from "./GenericInvestModal";
import { GenericRedeemModal } from "./GenericRedeemModal";

const APY = 0.08; // 8% midpoint of 6-10%

export const RendaFixaAmericanaCard = () => {
  const [investOpen, setInvestOpen] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState(false);
  const { balance, deposit, withdraw, refetch } = useMapleLending();
  const { rate } = useUsdBrlRate();

  const yield6m = balance * (APY / 2);
  const yield1y = balance * APY;

  const fmt = (v: number) =>
    v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  const fmtBrl = (v: number) =>
    v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <>
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">Renda Fixa Americana</h4>
          <Badge className="bg-green-500/15 text-green-600 border-green-500/30 hover:bg-green-500/20">
            <TrendingUp className="h-3 w-3 mr-1" />Ativo
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Empreste seu dólar para instituições e receba juros mensais.
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">Renda fixa</span></div>
          <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">~6–10% a.a.</span></div>
          <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">Mensal</span></div>
          <div><span className="text-muted-foreground">Moeda:</span> <span className="font-medium">Dólar (USDC)</span></div>
        </div>

        {balance > 0 && (
          <div className="rounded-lg border bg-muted/50 p-3 space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Seu investimento:</span>{" "}
              <span className="font-semibold">{fmt(balance)} USDC</span>
              {rate && <span className="text-muted-foreground"> (~R$ {fmtBrl(balance * rate)})</span>}
            </div>
            <div className="border-t pt-2 space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento em 6 meses:</span>
                <span className="font-medium text-green-600">
                  +{fmt(yield6m)} USDC
                  {rate && <span className="text-muted-foreground"> (~R$ {fmtBrl(yield6m * rate)})</span>}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento em 1 ano:</span>
                <span className="font-medium text-green-600">
                  +{fmt(yield1y)} USDC
                  {rate && <span className="text-muted-foreground"> (~R$ {fmtBrl(yield1y * rate)})</span>}
                </span>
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
        title="Investir em Renda Fixa Americana"
        description="Empreste seu dólar para instituições financeiras e receba juros mensais em USDC."
        apyPercent={8}
        infoText="Seu USDC é convertido em syrupUSDC (Maple Finance). O rendimento é embutido no token e se acumula automaticamente."
        successText="Investimento realizado com sucesso! Seu dólar já está rendendo juros mensais."
        deposit={deposit}
      />
      <GenericRedeemModal
        open={redeemOpen} onOpenChange={setRedeemOpen}
        balance={balance} onSuccess={refetch} withdraw={withdraw}
        feeFeature="renda_real" feeToken="USDC"
      />
    </>
  );
};
