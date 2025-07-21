
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield } from "lucide-react";

export const BlockchainBenefits: React.FC = () => {
  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <CardTitle className="text-sm sm:text-base">Por que usar Blockchain Insurance?</CardTitle>
      </CardHeader>
      <CardContent className="px-4 sm:px-6">
        <ul className="text-sm space-y-3">
          <li className="flex items-start gap-2">
            <div className="rounded-full bg-primary/10 p-1 mt-0.5 flex-shrink-0">
              <Shield className="h-3 w-3 text-primary" />
            </div>
            <span>Executado por smart contracts</span>
          </li>
          <li className="flex items-start gap-2">
            <div className="rounded-full bg-primary/10 p-1 mt-0.5 flex-shrink-0">
              <Shield className="h-3 w-3 text-primary" />
            </div>
            <span>Processamento automático</span>
          </li>
          <li className="flex items-start gap-2">
            <div className="rounded-full bg-primary/10 p-1 mt-0.5 flex-shrink-0">
              <Shield className="h-3 w-3 text-primary" />
            </div>
            <span>Sem intermediários</span>
          </li>
          <li className="flex items-start gap-2">
            <div className="rounded-full bg-primary/10 p-1 mt-0.5 flex-shrink-0">
              <Shield className="h-3 w-3 text-primary" />
            </div>
            <span>Verificação via oracles</span>
          </li>
        </ul>
      </CardContent>
    </Card>
  );
};
