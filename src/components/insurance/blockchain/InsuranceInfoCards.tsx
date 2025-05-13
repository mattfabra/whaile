
import React from 'react';
import { Card } from "@/components/ui/card";
import { Check } from "lucide-react";

export const InsuranceInfoCards: React.FC = () => {
  return (
    <div className="grid gap-6 md:grid-cols-2 mb-8">
      <Card className="p-4">
        <h3 className="font-semibold mb-4">O que está Coberto</h3>
        <ul className="space-y-3">
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            <span>Falhas e exploits em smart contracts</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            <span>Atrasos e cancelamentos de voo</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            <span>Garantias de entrega</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            <span>Proteção contra cancelamento de eventos</span>
          </li>
        </ul>
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold mb-4">Como Funciona</h3>
        <ol className="space-y-2 list-decimal list-inside text-muted-foreground">
          <li>Selecione seu tipo de cobertura e valor</li>
          <li>O smart contract bloqueia o pagamento do prêmio</li>
          <li>Receba sua apólice como um NFT</li>
          <li>Os oracles monitoram eventos cobertos</li>
          <li>Pagamento automático se as condições forem atendidas</li>
        </ol>
      </Card>
    </div>
  );
};
