
import React from "react";
import { AlertDialogDescription } from "@/components/ui/alert-dialog";
import { formatDecimal } from "@/lib/utils";

interface PositionDescriptionProps {
  type: "lending" | "borrowing";
  totalAmount: number;
  symbol: string;
  position: any;
  hasEnoughLiquidity: boolean;
  hasSufficientBalance: boolean;
  availableBalance: number;
}

export function PositionDescription({
  type,
  totalAmount,
  symbol,
  position,
  hasEnoughLiquidity,
  hasSufficientBalance,
  availableBalance
}: PositionDescriptionProps) {
  const operationVerb = type === "lending" ? "resgatar" : "pagar";

  return (
    <AlertDialogDescription>
      Você está prestes a {operationVerb} {formatDecimal(totalAmount)} {symbol}.
      {type === "lending" && (
        <>
          {" "}Este valor inclui o principal e juros acumulados.
          {!hasEnoughLiquidity && (
            <p className="text-destructive mt-2">
              Atenção: O pool está com liquidez reduzida no momento. Você pode não conseguir resgatar o valor total.
            </p>
          )}
        </>
      )}
      {type === "borrowing" && (
        <>
          {" "}Este valor inclui o empréstimo original e juros acumulados. Ao pagar, você receberá de volta seu colateral de {formatDecimal(position.collateral?.amount || 0)} {position.collateral?.asset}.
          {!hasSufficientBalance && (
            <p className="text-destructive mt-2">
              Atenção: Saldo insuficiente para quitar este empréstimo. Necessário: {formatDecimal(totalAmount)} {symbol}. Disponível: {formatDecimal(availableBalance)} {symbol}.
            </p>
          )}
        </>
      )}
    </AlertDialogDescription>
  );
}
