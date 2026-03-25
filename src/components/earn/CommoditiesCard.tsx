import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Wheat } from 'lucide-react';

export const CommoditiesCard = () => {
  return (
    <Card className="p-5 space-y-3 opacity-80">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold flex items-center gap-2">
          <Wheat className="h-4 w-4" />
          Commodities Brasileiras
        </h4>
        <Badge variant="secondary" className="bg-muted text-muted-foreground border-border">
          Em breve
        </Badge>
      </div>

      <p className="text-sm text-muted-foreground">
        Em breve — Invista em soja, milho e café brasileiros tokenizados. Acompanhe o agronegócio brasileiro de onde estiver.
      </p>

      <div className="grid grid-cols-2 gap-2 text-sm">
        <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">Moderado</span></div>
        <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-muted-foreground">A definir</span></div>
        <div><span className="text-muted-foreground">Ativos:</span> <span className="font-medium">Soja, Milho, Café</span></div>
        <div><span className="text-muted-foreground">Moeda:</span> <span className="font-medium">USDC</span></div>
      </div>

      <Button disabled className="w-full">
        Em breve
      </Button>
    </Card>
  );
};
