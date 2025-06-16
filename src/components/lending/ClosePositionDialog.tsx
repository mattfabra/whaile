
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
import { getTokenLiquidity } from "@/services/crypto/lending";

interface ClosePositionDialogProps {
  positionId: string;
  type: "lending" | "borrowing";
  symbol: string;
  onOpenChange: (open: boolean) => void;
}

export function ClosePositionDialog({
  positionId,
  type,
  symbol,
  onOpenChange
}: ClosePositionDialogProps) {
  const { withdrawLending, repayBorrowing, lendingPositions, borrowingPositions, assets } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [position, setPosition] = useState<any>(null);
  const [operationDetails, setOperationDetails] = useState<string>("");
  
  // Get position details
  useEffect(() => {
    if (type === "lending") {
      const lendingPosition = lendingPositions.find(p => p.id === positionId);
      if (lendingPosition) {
        setPosition(lendingPosition);
        console.log("📋 [CLOSE DIALOG] Found lending position:", lendingPosition);
      }
    } else {
      const borrowingPosition = borrowingPositions.find(p => p.id === positionId);
      if (borrowingPosition) {
        setPosition(borrowingPosition);
        console.log("📋 [CLOSE DIALOG] Found borrowing position:", borrowingPosition);
      }
    }
  }, [positionId, type, lendingPositions, borrowingPositions]);
  
  // Check pool liquidity for lending positions
  const poolLiquidity = getTokenLiquidity(symbol);
  const totalAmount = position ? position.amount + (position.interest || 0) : 0;
  const hasEnoughLiquidity = position && 
    ((type === "lending" && totalAmount <= poolLiquidity * 0.5) || type === "borrowing");
  
  // Check user balance for borrowing positions
  const userAsset = assets.find(a => a.symbol === symbol);
  const hasEnoughBalance = type === "borrowing" ? 
    (userAsset && userAsset.amount >= totalAmount) : true;
  
  console.log("🔍 [CLOSE DIALOG] Validation details:", {
    type,
    symbol,
    position: position?.id,
    totalAmount,
    poolLiquidity,
    hasEnoughLiquidity,
    userAsset: userAsset ? `${userAsset.amount} ${userAsset.symbol}` : 'none',
    hasEnoughBalance
  });
  
  const handleClose = async () => {
    setLoading(true);
    setError(null);
    
    try {
      let success = false;
      
      if (type === "lending" && position) {
        if (!hasEnoughLiquidity) {
          console.warn("⚠️ [CLOSE DIALOG] Insufficient pool liquidity");
          setError("Liquidez insuficiente no pool no momento. Tente novamente em breve.");
          setLoading(false);
          return;
        }
        
        console.log("🏦 [CLOSE DIALOG] Processing lending withdrawal:", { positionId, totalAmount });
        setOperationDetails(`Resgatando ${totalAmount.toFixed(6)} ${symbol}...`);
        
        success = await withdrawLending(positionId, totalAmount);
        
        if (success) {
          console.log("✅ [CLOSE DIALOG] Lending withdrawal successful");
          setOperationDetails(`${totalAmount.toFixed(6)} ${symbol} creditados na sua carteira`);
        }
      } else if (type === "borrowing") {
        if (!hasEnoughBalance) {
          console.warn("⚠️ [CLOSE DIALOG] Insufficient user balance");
          setError(`Saldo insuficiente. Você precisa de ${totalAmount.toFixed(6)} ${symbol} para quitar este empréstimo.`);
          setLoading(false);
          return;
        }
        
        console.log("💳 [CLOSE DIALOG] Processing borrowing repayment:", { positionId, totalAmount });
        setOperationDetails(`Quitando empréstimo de ${totalAmount.toFixed(6)} ${symbol}...`);
        
        success = await repayBorrowing(positionId, totalAmount);
        
        if (success && position?.collateral) {
          console.log("✅ [CLOSE DIALOG] Borrowing repayment successful");
          setOperationDetails(`Empréstimo quitado. Colateral de ${position.collateral.amount.toFixed(6)} ${position.collateral.asset} liberado.`);
        }
      }
      
      if (!success) {
        const errorMsg = type === "lending" 
          ? "Não foi possível processar o resgate. Tente novamente." 
          : "Não foi possível processar o pagamento. Verifique seu saldo.";
        
        console.error("❌ [CLOSE DIALOG] Operation failed");
        setError(errorMsg);
      } else {
        console.log("✅ [CLOSE DIALOG] Operation successful, closing dialog");
        setTimeout(() => {
          onOpenChange(false);
        }, 1500); // Show success message for 1.5 seconds before closing
      }
    } catch (error) {
      console.error("❌ [CLOSE DIALOG] Error during operation:", error);
      setError("Ocorreu um erro ao processar sua solicitação.");
    } finally {
      if (!operationDetails.includes("creditados") && !operationDetails.includes("liberado")) {
        setLoading(false);
      }
    }
  };

  const handleCancel = () => {
    console.log("❌ [CLOSE DIALOG] Operation cancelled by user");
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
  const canProceed = (type === "lending" && hasEnoughLiquidity) || (type === "borrowing" && hasEnoughBalance);
  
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
              {!hasEnoughBalance && (
                <p className="text-destructive mt-2">
                  Atenção: Você não possui saldo suficiente de {symbol} para quitar este empréstimo.
                </p>
              )}
            </>
          )}
        </AlertDialogDescription>
      </AlertDialogHeader>
      
      {error && (
        <div className="p-3 bg-destructive/10 rounded-md text-destructive text-sm mb-4">
          {error}
        </div>
      )}
      
      {operationDetails && !error && (
        <div className="p-3 bg-primary/10 rounded-md text-primary text-sm mb-4">
          {operationDetails}
        </div>
      )}
      
      <AlertDialogFooter>
        <AlertDialogCancel onClick={handleCancel} disabled={loading}>
          Cancelar
        </AlertDialogCancel>
        <Button 
          variant={type === "lending" ? "default" : "destructive"}
          className="w-full"
          disabled={loading || !canProceed}
          onClick={handleClose}
        >
          {loading && <Spinner className="mr-2 h-4 w-4" />}
          {loading ? "Processando..." : `Confirmar ${operationType}`}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
