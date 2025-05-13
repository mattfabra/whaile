
import React from "react";
import { AlertCircle, Shield } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function InfoAlert() {
  return (
    <div className="space-y-4">
      <div className="bg-muted p-4 rounded-lg mt-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
          <div className="text-sm text-muted-foreground">
            <p className="mb-2">
              O Full Coverage Pack utiliza contratos inteligentes para processar reembolsos automaticamente. 
              Todos os pedidos são analisados em até 24 horas, com pagamentos processados em até 48 horas após aprovação.
            </p>
            <p>
              Ao adquirir este pacote, você receberá um NFT exclusivo que representa sua apólice na blockchain, 
              garantindo transparência e imutabilidade do seu contrato de seguro.
            </p>
          </div>
        </div>
      </div>
      
      <Alert variant="default" className="bg-green-50 border-green-200">
        <Shield className="h-4 w-4 text-green-500" />
        <AlertTitle>Cancelamento flexível</AlertTitle>
        <AlertDescription className="text-sm text-muted-foreground">
          Você pode cancelar esta cobertura a qualquer momento após 7 dias da contratação. 
          O reembolso será proporcional ao período não utilizado, com retenção de 30% a título de custos administrativos.
        </AlertDescription>
      </Alert>
    </div>
  );
}
