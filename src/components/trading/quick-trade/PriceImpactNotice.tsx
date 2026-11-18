import React from "react";
import { AlertTriangle, OctagonAlert } from "lucide-react";
import { formatImpactPct, type PriceImpactAssessment } from "@/lib/swap/priceImpactGuard";

export const PriceImpactNotice: React.FC<{ assessment: PriceImpactAssessment }> = ({ assessment }) => {
  const { level, impactPct, valueLossPct } = assessment;
  const loss = valueLossPct !== null ? formatImpactPct(valueLossPct) : null;

  if (level === "ok") {
    return (
      <p className="text-center text-xs text-muted-foreground">
        Impacto de preço: {formatImpactPct(impactPct)}
      </p>
    );
  }

  if (level === "warning") {
    return (
      <div role="status" className="flex gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="leading-normal">
          Atenção: impacto de preço de {formatImpactPct(impactPct)}
          {loss ? `, perda estimada de ${loss} do valor` : ""}. Você vai receber menos do que o preço de mercado.
        </p>
      </div>
    );
  }

  return (
    <div role="alert" className="flex gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
      <OctagonAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="leading-normal">
        Swap bloqueado: impacto de preço de {formatImpactPct(impactPct)}
        {loss ? ` e perda estimada de ${loss} do valor` : ""}. Este par está sem liquidez suficiente no momento. Tente um valor menor ou mais tarde.
      </p>
    </div>
  );
};
