import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrendingUp } from "lucide-react";
import { useMeteoraVault } from "@/hooks/useMeteoraVault";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { GenericInvestModal } from "./GenericInvestModal";
import { GenericRedeemModal } from "./GenericRedeemModal";
import { useLanguage } from "@/contexts/LanguageContext";

export const MeteoraVaultCard = () => {
  const { t } = useLanguage();
  const [investOpen, setInvestOpen] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState(false);
  const { balance, deposit, withdraw, refetch } = useMeteoraVault();
  const { rate } = useUsdBrlRate();

  const yield6m = balance * 0.10;
  const yield1y = balance * 0.20;

  return (
    <>
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">{t("earn.investOptimizedTitle")}</h4>
          <Badge className="bg-success/15 text-success border-success/30 hover:bg-success/20">
            <TrendingUp className="h-3 w-3 mr-1" />{t("common.active")}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Seu dinheiro é alocado automaticamente nas melhores oportunidades do mercado para maximizar seu rendimento em dólar.
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">{t("common.profile")}:</span> <span className="font-medium">Moderado</span></div>
          <div><span className="text-muted-foreground">{t("common.yield")}:</span> <span className="font-medium text-primary">~15-25% a.a.</span></div>
          <div><span className="text-muted-foreground">{t("common.frequency")}:</span> <span className="font-medium">Contínua</span></div>
          <div><span className="text-muted-foreground">{t("common.currency")}:</span> <span className="font-medium">{t("lending.dollarUsdc")}</span></div>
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
                <span className="font-medium text-success">+{yield6m.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} USDC</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rendimento em 1 ano:</span>
                <span className="font-medium text-success">+{yield1y.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} USDC</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button onClick={() => setInvestOpen(true)} className="flex-1">{t("common.investNow")}</Button>
          {balance > 0 && (
            <Button variant="outline" onClick={() => setRedeemOpen(true)} className="flex-1">{t("common.redeem")}</Button>
          )}
        </div>
      </Card>

      <GenericInvestModal
        open={investOpen} onOpenChange={setInvestOpen} onSuccess={refetch}
        title="Investir em Rendimento Otimizado"
        description="Seu dinheiro é alocado nas melhores oportunidades automaticamente. Rendimento estimado de 20% ao ano."
        apyPercent={20}
        infoText="Seu investimento é otimizado automaticamente entre as melhores oportunidades do mercado para maximizar o rendimento."
        successText="Investimento realizado com sucesso! Seu dinheiro já está sendo otimizado automaticamente."
        deposit={deposit}
      />
      <GenericRedeemModal open={redeemOpen} onOpenChange={setRedeemOpen} balance={balance} onSuccess={refetch} withdraw={withdraw} />
    </>
  );
};
