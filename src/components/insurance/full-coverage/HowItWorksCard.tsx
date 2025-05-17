
import React from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent
} from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";

export const HowItWorksCard: React.FC = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Como funciona o Full Coverage?</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        <p className="mb-4">
          O Full Pack usa contratos inteligentes para processar reembolsos automáticos. Análise em até 24h e pagamento em até 48h após aprovação.
        </p>
        
        <ul className="space-y-2">
          <li className="flex items-start gap-2">
            <div className="rounded-full bg-primary/10 p-1 mt-0.5">
              <ShieldCheck className="h-3 w-3 text-primary" />
            </div>
            <span>Cobertura contra todos os tipos de riscos</span>
          </li>
          <li className="flex items-start gap-2">
            <div className="rounded-full bg-primary/10 p-1 mt-0.5">
              <ShieldCheck className="h-3 w-3 text-primary" />
            </div>
            <span>Economia de 10% em relação aos planos separados</span>
          </li>
          <li className="flex items-start gap-2">
            <div className="rounded-full bg-primary/10 p-1 mt-0.5">
              <ShieldCheck className="h-3 w-3 text-primary" />
            </div>
            <span>Análise rápida de sinistros</span>
          </li>
          <li className="flex items-start gap-2">
            <div className="rounded-full bg-primary/10 p-1 mt-0.5">
              <ShieldCheck className="h-3 w-3 text-primary" />
            </div>
            <span>Pagamento garantido por smart contracts</span>
          </li>
        </ul>
      </CardContent>
    </Card>
  );
};
