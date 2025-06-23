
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
import { hasEnoughBalanceForLending, formatDecimal } from "@/lib/utils";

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
  const { withdrawLending, repayBorrowing, lendingPositions, borrowingPositions, assets, balance } = useWallet();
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
  
  // For borrowing positions, check if user has enough balance with enhanced tolerance for lending
  const getAvailableBalance = (): number => {
    if (symbol.toUpperCase() === 'USDT') {
      // For USDT, check both USDT assets and balance
      const usdtAsset = assets.find(a => a.symbol.toUpperCase() === 'USDT');
      const usdtAmount = usdtAsset ? usdtAsset.amount : 0;
      return balance + usdtAmount;
    } else {
      // For other assets, check the specific asset amount
      const userAsset = assets.find(a => a.symbol.toUpperCase() === symbol.toUpperCase());
      return userAsset ? userAsset.amount : 0;
    }
  };
  
  const availableBalance = getAvailableBalance();
  const hasSufficientBalance = type === "borrowing" ? hasEnoughBalanceForLending(availableBalance, totalAmount) : true;
  
  console.log("🔍 [CLOSE DIALOG] Balance validation with enhanced tolerance:", {
    type,
    symbol,
    position: position?.id,
    totalAmount: formatDecimal(totalAmount),
    availableBalance: formatDecimal(availableBalance),
    hasSufficientBalance,
    balanceDifference: formatDecimal(availableBalance - totalAmount),
    assets: assets.map(a => `${a.symbol}: ${formatDecimal(a.amount)}`),
    balance: formatDecimal(balance),
    tolerance: "1e-6 (0.000001)"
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
        
        console.log("🏦 [CLOSE DIALOG] Processing lending withdrawal:", { positionId, totalAmount: formatDecimal(totalAmount) });
        setOperationDetails(`Resgatando ${formatDecimal(totalAmount)} ${symbol}...`);
        
        success = await withdrawLending(positionId, totalAmount);
        
        if (success) {
          console.log("✅ [CLOSE DIALOG] Lending withdrawal successful");
          setOperationDetails(`${formatDecimal(totalAmount)} ${symbol} creditados na sua carteira`);
        }
      } else if (type === "borrowing") {
        if (!hasSufficientBalance) {
          const shortfall = totalAmount - availableBalance;
          console.warn("⚠️ [CLOSE DIALOG] Insufficient user balance for repayment:", {
            availableBalance: formatDecimal(availableBalance),
            totalAmount: formatDecimal(totalAmount),
            shortfall: formatDecimal(shortfall)
          });
          setError(`Saldo insuficiente para quitar este empréstimo. Necessário: ${formatDecimal(totalAmount)} ${symbol}. Disponível: ${formatDecimal(availableBalance)} ${symbol}. Faltam: ${formatDecimal(shortfall)} ${symbol}.`);
          setLoading(false);
          return;
        }
        
        console.log("💳 [CLOSE DIALOG] Processing borrowing repayment:", { 
          positionId, 
          totalAmount: formatDecimal(totalAmount), 
          availableBalance: formatDecimal(availableBalance),
          balanceCheck: hasSufficientBalance,
          tolerance: "1e-6"
        });
        setOperationDetails(`Quitando empréstimo de ${formatDecimal(totalAmount)} ${symbol}...`);
        
        success = await repayBorrowing(positionId, totalAmount);
        
        if (success && position?.collateral) {
          console.log("✅ [CLOSE DIALOG] Borrowing repayment successful");
          setOperationDetails(`Empréstimo quitado. Colateral de ${formatDecimal(position.collateral.amount)} ${position.collateral.asset} liberado.`);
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
  const canProceed = (type === "lending" && hasEnoughLiquidity) || (type === "borrowing" && hasSufficientBalance);
  
  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Confirmar {operationType}</AlertDialogTitle>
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
