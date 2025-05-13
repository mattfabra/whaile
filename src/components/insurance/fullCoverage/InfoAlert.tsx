
import { AlertCircle, Clock } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export const InfoAlert = () => {
  return (
    <Alert className="mt-6 bg-muted/50">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Processamento de Reembolsos</AlertTitle>
      <AlertDescription className="text-xs mt-2 space-y-2">
        <p>
          O Full Pack usa contratos inteligentes para processar reembolsos automáticos.
          Após um sinistro, a análise é feita em até 24 horas e o pagamento em até
          48 horas após aprovação.
        </p>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          <span>Tempo médio de pagamento: 36 horas</span>
        </div>
      </AlertDescription>
    </Alert>
  );
};
