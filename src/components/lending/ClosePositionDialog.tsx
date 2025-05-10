
import React, { useState } from "react";
import {
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useLending } from "@/hooks/useLending";
import { useBorrowing } from "@/hooks/useBorrowing";
import { useInsurance } from "@/hooks/useInsurance";
import { useToast } from "@/hooks/use-toast";
import { Spinner } from "../ui/spinner";
import { BorrowingPosition } from "@/types/wallet";

interface ClosePositionDialogProps {
  positionId: string;
  type: "lending" | "borrowing";
  symbol: string;
}

export function ClosePositionDialog({ positionId, type, symbol }: ClosePositionDialogProps) {
  const { lendingPositions, withdrawLending } = useLending();
  const { borrowingPositions, repayBorrowing } = useBorrowing();
  const [processing, setProcessing] = useState(false);
  const { toast } = useToast();
  
  // Find the position based on ID and type
  const position = type === "lending" 
    ? lendingPositions.find(p => p.id === positionId) 
    : borrowingPositions.find(p => p.id === positionId);
  
  if (!position) {
    return (
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Posição não encontrada</AlertDialogTitle>
          <AlertDialogDescription>
            Não foi possível encontrar os detalhes desta posição.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Fechar</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    );
  }
  
  const handleClosePosition = async () => {
    setProcessing(true);
    
    try {
      let success = false;
      
      if (type === "lending") {
        // Withdraw full amount for lending positions
        success = await withdrawLending(positionId, position.amount);
      } else {
        // Repay full amount for borrowing positions
        success = await repayBorrowing(positionId, position.amount);
      }
      
      if (success) {
        toast({
          title: type === "lending" ? "Resgate concluído" : "Operação encerrada",
          description: `Valor ${type === "lending" ? "adicionado" : "debitado"} ao seu saldo.`,
        });
      }
    } catch (error) {
      console.error("Error closing position:", error);
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao processar sua solicitação.",
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
    }
  };
  
  // Type guard to check if position is a BorrowingPosition
  const isBorrowingPosition = (pos: any): pos is BorrowingPosition => {
    return pos && 'collateral' in pos;
  };
  
  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {type === "lending" ? "Resgatar empréstimo" : "Encerrar financiamento"}
        </AlertDialogTitle>
        <AlertDialogDescription>
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span>Token:</span>
              <span className="font-medium">{position.asset}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span>Valor {type === "lending" ? "emprestado" : "tomado"}:</span>
              <span className="font-medium">{position.amount.toLocaleString()} {position.asset}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span>Juros acumulados:</span>
              <span className="font-medium">{position.interest.toLocaleString()} {position.asset}</span>
            </div>
            
            <div className="flex items-center justify-between font-medium">
              <span>Total a {type === "lending" ? "receber" : "pagar"}:</span>
              <span>{(position.amount + position.interest).toLocaleString()} {position.asset}</span>
            </div>
            
            {type === "borrowing" && isBorrowingPosition(position) && (
              <div className="mt-4 p-3 bg-primary/5 rounded-lg">
                <p className="text-sm font-medium mb-1">Colateral a ser liberado:</p>
                <p>
                  {position.collateral.amount.toLocaleString()} {position.collateral.asset}
                </p>
              </div>
            )}
          </div>
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={processing}>Cancelar</AlertDialogCancel>
        <Button 
          onClick={handleClosePosition}
          disabled={processing}
        >
          {processing && (
            <Spinner className="mr-2 h-4 w-4 animate-spin" />
          )}
          {type === "lending" ? "Encerrar e Resgatar" : "Encerrar e Pagar"}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
