
import React from "react";
import { AlertCircle } from "lucide-react";

export function InfoAlert() {
  return (
    <div className="bg-muted p-4 rounded-lg mt-6">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
        <p className="text-sm text-muted-foreground">
          O Full Coverage Pack utiliza contratos inteligentes para processar reembolsos automaticamente. 
          Todos os pedidos são analisados em até 24 horas, com pagamentos processados em até 48 horas após aprovação.
        </p>
      </div>
    </div>
  );
}
