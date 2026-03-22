import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lock } from "lucide-react";

const assets = [
  { name: "Títulos Públicos Brasil", profile: "Estável", yield: "~12% a.a.", frequency: "Semestral", description: "Títulos do Tesouro Nacional tokenizados." },
  { name: "Crédito Privado Brasil", profile: "Moderado", yield: "~14% a.a.", frequency: "Mensal", description: "Debêntures e CRIs tokenizados de emissores selecionados." },
];

export const BrazilAssets = () => (
  <div className="grid gap-4 sm:grid-cols-2">
    {assets.map((asset) => (
      <Card key={asset.name} className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold">{asset.name}</h4>
          <Badge variant="secondary"><Lock className="h-3 w-3 mr-1" />Em breve</Badge>
        </div>
        <p className="text-sm text-muted-foreground">{asset.description}</p>
        <p className="text-xs text-muted-foreground italic">
          Em breve — Tesouro Selic tokenizado chegando para você
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">{asset.profile}</span></div>
          <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">{asset.yield}</span></div>
          <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">{asset.frequency}</span></div>
          <div><span className="text-muted-foreground">País:</span> <span className="font-medium">🇧🇷 Brasil</span></div>
        </div>
      </Card>
    ))}
  </div>
);
