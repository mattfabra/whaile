import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lock } from "lucide-react";

const assets = [
  { name: "Títulos do Governo EUA", profile: "Estável", yield: "~5% a.a.", frequency: "Trimestral", description: "U.S. Treasury bonds tokenizados (T-Bills)." },
  { name: "Crédito Privado EUA", profile: "Moderado", yield: "~8% a.a.", frequency: "Mensal", description: "Corporate bonds e structured credit tokenizados." },
];

export const USAAssets = () => (
  <div className="grid gap-4 sm:grid-cols-2">
    {assets.map((asset) => (
      <Card key={asset.name} className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">{asset.name}</h4>
          <Badge variant="secondary"><Lock className="h-3 w-3 mr-1" />Em Preparação</Badge>
        </div>
        <p className="text-sm text-muted-foreground">{asset.description}</p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">{asset.profile}</span></div>
          <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">{asset.yield}</span></div>
          <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">{asset.frequency}</span></div>
          <div><span className="text-muted-foreground">País:</span> <span className="font-medium">🇺🇸 EUA</span></div>
        </div>
      </Card>
    ))}
  </div>
);
