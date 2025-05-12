
import { FileText } from "lucide-react";
import { Card } from "@/components/ui/card";

export const EmptyInsuranceState = () => {
  return (
    <Card className="p-6 text-center">
      <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
      <h3 className="text-lg font-medium mb-2">Nenhuma posição encontrada</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Você ainda não possui nenhuma posição de seguro ativa.
      </p>
    </Card>
  );
};
