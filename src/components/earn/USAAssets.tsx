import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Lock, TrendingUp } from "lucide-react";
import { useUSDYBalance } from "@/hooks/useUSDYBalance";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { InvestUSDYModal } from "./InvestUSDYModal";
import { RedeemUSDYModal } from "./RedeemUSDYModal";

export const USAAssets = () => {
  const [investOpen, setInvestOpen] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState(false);
  const { balance, refetch } = useUSDYBalance();
  const { rate } = useUsdBrlRate();

  const yield6m = balance * 0.025;
  const yield1y = balance * 0.05;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {/* Títulos do Governo EUA — ATIVO via Ondo/USDY */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">Títulos do Governo Americano</h4>
          <Badge className="bg-green-500/15 text-green-600 border-green-500/30 hover:bg-green-500/20">
            <TrendingUp className="h-3 w-3 mr-1" />Ativo
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Invista em títulos do governo dos Estados Unidos e receba rendimento em dólar. Rendimento estimado de ~5% ao ano.
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">Estável</span></div>
          <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">~5% a.a.</span></div>
          <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">Trimestral</span></div>
          <div><span className="text-muted-foreground">País:</span> <span className="font-medium">🇺🇸 EUA</span></div>
        </div>

        {balance > 0 && (
          <div className="rounded-lg border bg-muted/50 p-3 space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Seu investimento:</span>{" "}
              <span className="font-semibold">{balance.toFixed(4)} USDY</span>
              {rate && (
                <span className="text-muted-foreground"> (~R$ {(balance * rate).toFixed(2)})</span>
              )}
            </div>
            <div className="border-t pt-2 space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento em 6 meses:</span>
                <span className="font-medium text-green-600">
                  +{yield6m.toFixed(4)} USDY
                  {rate && <span className="text-muted-foreground"> (~R$ {(yield6m * rate).toFixed(2)})</span>}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento em 1 ano:</span>
                <span className="font-medium text-green-600">
                  +{yield1y.toFixed(4)} USDY
                  {rate && <span className="text-muted-foreground"> (~R$ {(yield1y * rate).toFixed(2)})</span>}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button onClick={() => setInvestOpen(true)} className="flex-1">
            Investir agora
          </Button>
          {balance > 0 && (
            <Button variant="outline" onClick={() => setRedeemOpen(true)} className="flex-1">
              Resgatar
            </Button>
          )}
        </div>
      </Card>

      {/* Crédito Privado EUA — Em breve */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">Crédito Privado EUA</h4>
          <Badge variant="secondary"><Lock className="h-3 w-3 mr-1" />Em breve</Badge>
        </div>
        <p className="text-sm text-muted-foreground">Títulos de dívida privada e crédito estruturado de empresas americanas.</p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">Moderado</span></div>
          <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">~8% a.a.</span></div>
          <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">Mensal</span></div>
          <div><span className="text-muted-foreground">País:</span> <span className="font-medium">🇺🇸 EUA</span></div>
        </div>
      </Card>

      <InvestUSDYModal open={investOpen} onOpenChange={setInvestOpen} onSuccess={refetch} />
      <RedeemUSDYModal open={redeemOpen} onOpenChange={setRedeemOpen} balance={balance} onSuccess={refetch} />
    </div>
  );
};
