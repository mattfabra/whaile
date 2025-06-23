
import { useState, useEffect } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { getTokenLiquidity } from "@/services/crypto/lending";
import { formatDecimal } from "@/lib/utils";
import { validateRepaymentBalance, generateBalanceErrorMessage } from "@/utils/financialValidation";

interface UseClosePositionDialogProps {
  positionId: string;
  type: "lending" | "borrowing";
  symbol: string;
  onOpenChange: (open: boolean) => void;
}

export function useClosePositionDialog({
  positionId,
  type,
  symbol,
  onOpenChange
}: UseClosePositionDialogProps) {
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
  
  // Enhanced balance calculation with centralized validation
  const getAvailableBalance = (): number => {
    const symbolUpper = symbol.toUpperCase();
    
    console.log("💰 [CLOSE DIALOG] Calculating available balance for:", symbolUpper);
    
    if (symbolUpper === 'USDT') {
      // For USDT, check both USDT assets and USD balance
      const usdtAsset = assets.find(a => a.symbol.toUpperCase() === 'USDT');
      const usdtAmount = usdtAsset ? usdtAsset.amount : 0;
      const totalUsdt = balance + usdtAmount;
      
      console.log("💰 [CLOSE DIALOG] USDT balance calculation:", {
        usdBalance: formatDecimal(balance),
        usdtAssetAmount: formatDecimal(usdtAmount),
        totalAvailable: formatDecimal(totalUsdt)
      });
      
      return totalUsdt;
    } else {
      // For other assets, check the specific asset amount
      const userAsset = assets.find(a => a.symbol.toUpperCase() === symbolUpper);
      const assetAmount = userAsset ? userAsset.amount : 0;
      
      console.log("💰 [CLOSE DIALOG] Asset balance calculation:", {
        asset: symbolUpper,
        availableAmount: formatDecimal(assetAmount)
      });
      
      return assetAmount;
    }
  };
  
  const availableBalance = getAvailableBalance();
  
  // Enhanced repayment validation with micro-precision handling
  const repaymentValidation = type === "borrowing" 
    ? validateRepaymentBalance(availableBalance, totalAmount, symbol, "close_position_repayment")
    : { isValid: true, withinTolerance: true, adjustedAmount: totalAmount, message: undefined };
  
  const hasSufficientBalance = type === "borrowing" ? repaymentValidation.isValid : true;
  
  console.log("🔍 [CLOSE DIALOG] Enhanced repayment validation:", {
    type,
    symbol,
    positionId: position?.id,
    totalAmount: formatDecimal(totalAmount),
    availableBalance: formatDecimal(availableBalance),
    hasSufficientBalance,
    withinTolerance: repaymentValidation.withinTolerance,
    adjustedAmount: formatDecimal(repaymentValidation.adjustedAmount),
    validationMessage: repaymentValidation.message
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
        // Enhanced validation with repayment-specific logic
        if (!repaymentValidation.isValid) {
          console.warn("⚠️ [CLOSE DIALOG] Insufficient balance for repayment:", {
            availableBalance: formatDecimal(availableBalance),
            totalAmount: formatDecimal(totalAmount),
            withinTolerance: repaymentValidation.withinTolerance,
            message: repaymentValidation.message
          });
          
          setError(repaymentValidation.message || `Saldo insuficiente para pagar ${formatDecimal(totalAmount)} ${symbol}`);
          setLoading(false);
          return;
        }
        
        // Use adjusted amount for micro-precision cases
        const paymentAmount = repaymentValidation.adjustedAmount;
        
        console.log("💳 [CLOSE DIALOG] Processing borrowing repayment:", { 
          positionId, 
          originalAmount: formatDecimal(totalAmount),
          adjustedAmount: formatDecimal(paymentAmount),
          availableBalance: formatDecimal(availableBalance),
          withinTolerance: repaymentValidation.withinTolerance
        });
        
        if (repaymentValidation.withinTolerance && repaymentValidation.message) {
          setOperationDetails(repaymentValidation.message);
        } else {
          setOperationDetails(`Quitando empréstimo de ${formatDecimal(paymentAmount)} ${symbol}...`);
        }
        
        success = await repayBorrowing(positionId, paymentAmount);
        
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

  // Enhanced validation for proceed capability using repayment-specific validation
  const canProceed = (type === "lending" && hasEnoughLiquidity) || 
                    (type === "borrowing" && repaymentValidation.isValid);

  return {
    loading,
    error,
    position,
    operationDetails,
    totalAmount,
    hasEnoughLiquidity,
    hasSufficientBalance,
    availableBalance,
    canProceed,
    handleClose,
    handleCancel
  };
}
