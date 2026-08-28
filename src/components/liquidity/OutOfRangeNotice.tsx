import React from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  /** Par da posição, usado só no texto. */
  pair?: string;
  /** Versão compacta (uma linha) para grids densos. */
  compact?: boolean;
  className?: string;
  /** Quando informado, mostra o botão que resgata e reabre a posição centrada no preço de hoje. */
  onRecenter?: () => void;
  isRecentering?: boolean;
}

/**
 * Aviso tranquilizador quando o preço sai da faixa da posição de liquidez.
 * O dinheiro continua na pool e seguro — apenas para de gerar taxas.
 */
export const OutOfRangeNotice: React.FC<Props> = ({
  pair, compact = false, className = "", onRecenter, isRecentering = false,
}) => {
  if (compact) {
    return (
      <p className={`text-[11px] text-muted-foreground flex items-start gap-1.5 ${className}`}>
        <Info className="h-3 w-3 mt-0.5 shrink-0" />
        <span>
          Fora da faixa: seu dinheiro está seguro na pool, só não está rendendo agora. Volta a render
          se o preço retornar à faixa.
        </span>
      </p>
    );
  }

  return (
    <div className={`rounded-lg border border-border bg-muted/40 p-3 flex items-start gap-2 ${className}`}>
      <Info className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="space-y-1">
        <p className="text-xs font-medium text-foreground">
          Posição fora da faixa{pair ? ` (${pair})` : ""}
        </p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Você não perdeu dinheiro. Na liquidez, você escolhe uma faixa de preço e só ganha taxas
          enquanto o preço está dentro dela. O preço saiu dessa faixa, então sua posição está parada:
          o valor continua na pool, seguro, e pode ser resgatado a qualquer momento. Se o preço voltar
          à faixa, ela volta a render sozinha. Se preferir, você pode resgatar e depositar de novo
          para recentralizar a faixa no preço de hoje.
        </p>
        {onRecenter && (
          <div className="pt-1">
            <Button size="sm" variant="outline" onClick={onRecenter} disabled={isRecentering}>
              {isRecentering ? "Recentralizando..." : "Recentralizar faixa"}
            </Button>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Resgata a posição atual e abre uma nova centrada no preço de hoje. Você paga só a taxa de rede
              das transações; a caução do aluguel volta e é usada de novo.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
