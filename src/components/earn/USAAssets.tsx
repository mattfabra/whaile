import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Lock, TrendingUp } from "lucide-react";
import { useUSDYBalance } from "@/hooks/useUSDYBalance";
import { InvestUSDYModal } from "./InvestUSDYModal";

export const USAAssets = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const { balance, refetch } = useUSDYBalance();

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
          <div className="rounded-lg border bg-muted/50 p-3 text-sm">
            <span className="text-muted-foreground">Seu investimento:</span>{" "}
            <span className="font-semibold">{balance.toFixed(4)} USDY</span>
          </div>
        )}

        <Button onClick={() => setModalOpen(true)} className="w-full">
          Investir agora
        </Button>
      </Card>

      {/* Crédito Privado EUA — Em breve */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">Crédito Privado EUA</h4>
          <Badge variant="secondary"><Lock className="h-3 w-3 mr-1" />Em breve</Badge>
        </div>
        <p className="text-sm text-muted-foreground">Corporate bonds e structured credit tokenizados.</p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">Moderado</span></div>
          <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">~8% a.a.</span></div>
          <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">Mensal</span></div>
          <div><span className="text-muted-foreground">País:</span> <span className="font-medium">🇺🇸 EUA</span></div>
        </div>
      </Card>

      <InvestUSDYModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSuccess={refetch}
      />
    </div>
  );
};
