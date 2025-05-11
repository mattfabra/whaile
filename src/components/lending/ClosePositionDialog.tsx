
import React, { useState, useEffect } from "react";
import {
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/contexts/WalletContext";
import { Spinner } from "../ui/spinner";
import { getTokenLiquidity } from "@/services/crypto/lending";  // Updated import

interface ClosePositionDialogProps {
  positionId: string;
  type: "lending" | "borrowing";
  symbol: string;
  onOpenChange: (open: boolean) => void; // Adicionando prop para controlar o estado do diálogo
}

export function ClosePositionDialog({
  positionId,
  type,
  symbol,
  onOpenChange
}: ClosePositionDialogProps) {
  const { withdrawLending, repayBorrowing, lendingPositions, borrowingPositions } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [position, setPosition] = useState<any>(null);
  
  // Get position details
  useEffect(() => {
    if (type === "lending") {
      const lendingPosition = lendingPositions.find(p => p.id === positionId);
      if (lendingPosition) setPosition(lendingPosition);
    } else {
      const borrowingPosition = borrowingPositions.find(p => p.id === positionId);
      if (borrowingPosition) setPosition(borrowingPosition);
    }
  }, [positionId, type, lendingPositions, borrowingPositions]);
  
  // Check pool liquidity
  const poolLiquidity = getTokenLiquidity(symbol);
  const hasEnoughLiquidity = position && 
    ((type === "lending" && position.amount + position.interest <= poolLiquidity * 0.1) || type === "borrowing");
  
  const handleClose = async () => {
    setLoading(true);
    setError(null);
    
    try {
      let success = false;
      
      if (type === "lending" && position) {
        if (!hasEnoughLiquidity) {
          setError("Liquidez insuficiente no momento. Tente novamente em breve.");
          setLoading(false);
          return;
        }
        
        // Withdraw full amount plus interest
        success = await withdrawLending(positionId, position.amount + position.interest);
      } else if (type === "borrowing") {
        // For borrowing, get the repayment amount
        if (position) {
          success = await repayBorrowing(positionId, position.amount + position.interest);
        }
      }
      
      if (!success) {
        setError(type === "lending" 
          ? "Não foi possível processar o resgate. Tente novamente." 
          : "Saldo insuficiente para encerrar o empréstimo.");
      } else {
        // Fechar o diálogo quando a operação for bem-sucedida
        onOpenChange(false);
      }
    } catch (error) {
      console.error("Error closing position:", error);
      setError("Ocorreu um erro ao processar sua solicitação.");
    } finally {
      setLoading(false);
    }
  };

  // Manipulador para o botão de cancelar
  const handleCancel = () => {
    onOpenChange(false);
  };
  
  if (!position) {
    return (
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Carregando...</AlertDialogTitle>
        </AlertDialogHeader>
        <Spinner className="mx-auto my-6" />
      </AlertDialogContent>
    );
  }
  
  const operationType = type === "lending" ? "resgate" : "pagamento";
  const operationVerb = type === "lending" ? "resgatar" : "pagar";
  const totalAmount = position.amount + (position.interest || 0);
  
  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Confirmar {operationType}</AlertDialogTitle>
        <AlertDialogDescription>
          Você está prestes a {operationVerb} {totalAmount.toFixed(6)} {symbol}.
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
              {" "}Este valor inclui o empréstimo original e juros acumulados. Ao pagar, você receberá de volta seu colateral de {position.collateral?.amount.toFixed(6)} {position.collateral?.asset}.
            </>
          )}
        </AlertDialogDescription>
      </AlertDialogHeader>
      
      {error && (
        <div className="p-3 bg-destructive/10 rounded-md text-destructive text-sm mb-4">
          {error}
        </div>
      )}
      
      <AlertDialogFooter>
        <AlertDialogCancel onClick={handleCancel}>
          Cancelar
        </AlertDialogCancel>
        <Button 
          variant={type === "lending" ? "default" : "destructive"}
          className="w-full"
          disabled={loading || (type === "lending" && !hasEnoughLiquidity)}
          onClick={handleClose}
        >
          {loading && <Spinner className="mr-2 h-4 w-4" />}
          {loading ? "Processando..." : `Confirmar ${operationType}`}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
