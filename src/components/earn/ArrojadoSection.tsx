import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lock } from "lucide-react";

export const ArrojadoSection = () => {
  return (
    <Card className="p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold">Oportunidades de Alto Rendimento</h4>
        <Badge variant="secondary">
          <Lock className="h-3 w-3 mr-1" />Em breve
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        Estratégias com maior potencial de rendimento. Recomendado para quem já tem experiência.
      </p>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">Arrojado</span></div>
        <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">Variável</span></div>
        <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">Variável</span></div>
        <div><span className="text-muted-foreground">Risco:</span> <span className="font-medium">Alto</span></div>
      </div>
    </Card>
  );
};
