import { Card } from "@/components/ui/card";
import { Shield, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const ProtectedLiquidity = () => {
  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h3 className="text-xl font-bold">Liquidez com Proteção</h3>
            <Badge variant="secondary" className="mt-1">
              <Lock className="h-3 w-3 mr-1" />
              Em Preparação
            </Badge>
          </div>
        </div>
        <p className="text-muted-foreground mb-6">
          Deposite dois tokens com parte protegida contra oscilações. Uma fração do valor é aplicada em ativos estáveis (RWA) para reduzir o impacto da volatilidade.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="p-4 border-dashed">
            <h4 className="font-semibold mb-2">Parte AMM</h4>
            <p className="text-sm text-muted-foreground">
              Parcela alocada em pools de liquidez tradicionais, gerando rendimento por taxas de swap.
            </p>
          </Card>
          <Card className="p-4 border-dashed">
            <h4 className="font-semibold mb-2">Parte Protegida</h4>
            <p className="text-sm text-muted-foreground">
              Parcela alocada em ativos estáveis ou RWA internos, preservando valor contra oscilações do mercado.
            </p>
          </Card>
        </div>
      </Card>
    </div>
  );
};
