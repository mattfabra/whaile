
import { Button } from "@/components/ui/button";
import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function RiskMitigationRules() {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon" className="h-8 w-8">
            <Info className="h-4 w-4" />
            <span className="sr-only">Regras de mitigação de risco</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent className="max-w-sm">
          <div className="text-sm">
            <p className="font-medium mb-1">Regras de Mitigação de Risco</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Máximo LTV: 80% para maior segurança</li>
              <li>Liquidação: Começando em 85% LTV</li>
              <li>Colateral diversificado: Reduz o risco de liquidação</li>
            </ul>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
