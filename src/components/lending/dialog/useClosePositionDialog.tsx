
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
      } else {
        console.error("❌ [CLOSE DIALOG] Lending position not found:", positionId);
      }
    } else {
      const borrowingPosition = borrowingPositions.find(p => p.id === positionId);
      if (borrowingPosition) {
        setPosition(borrowingPosition);
        console.log("📋 [CLOSE DIALOG] Found borrowing position:", borrowingPosition);
      } else {
        console.error("❌ [CLOSE DIALOG] Borrowing position not found:", positionId);
      }
    }
  }, [positionId, type, lendingPositions, borrowingPositions]);
  
  // Check pool liquidity for lending positions with detailed logging
  const poolLiquidity = getTokenLiquidity(symbol);
  const totalAmount = position ? position.amount + (position.interest || 0) : 0;
  
  console.log("💧 [CLOSE DIALOG] Liquidity analysis:", {
    symbol,
    poolLiquidity,
    totalAmount,
    liquidityThreshold: poolLiquidity * 0.9, // Using 90% threshold
    hasEnoughLiquidity: totalAmount <= poolLiquidity * 0.9
  });
  
  const hasEnoughLiquidity = position && 
    ((type === "lending" && totalAmount <= poolLiquidity * 0.9) || type === "borrowing"); // Relaxed to 90%
  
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
          const errorMsg = `Liquidez insuficiente no pool. Disponível: ${formatDecimal(poolLiquidity * 0.9)} ${symbol}, Necessário: ${formatDecimal(totalAmount)} ${symbol}`;
          console.warn("⚠️ [CLOSE DIALOG] Insufficient pool liquidity:", {
            available: poolLiquidity * 0.9,
            required: totalAmount,
            pool: poolLiquidity
          });
          setError(errorMsg);
          setLoading(false);
          return;
        }
        
        console.log("🏦 [CLOSE DIALOG] Processing lending withdrawal:", { 
          positionId, 
          totalAmount: formatDecimal(totalAmount),
          poolLiquidity: formatDecimal(poolLiquidity)
        });
        setOperationDetails(`Resgatando ${formatDecimal(totalAmount)} ${symbol}...`);
        
        try {
          success = await withdrawLending(positionId, totalAmount);
          
          if (success) {
            console.log("✅ [CLOSE DIALOG] Lending withdrawal successful");
            setOperationDetails(`${formatDecimal(totalAmount)} ${symbol} creditados na sua carteira`);
          } else {
            console.error("❌ [CLOSE DIALOG] Lending withdrawal failed - no specific error");
            setError("Não foi possível processar o resgate. Verifique se há liquidez suficiente no pool.");
          }
        } catch (withdrawError) {
          console.error("❌ [CLOSE DIALOG] Lending withdrawal error:", withdrawError);
          setError(`Erro no resgate: ${withdrawError instanceof Error ? withdrawError.message : 'Erro desconhecido'}`);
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
        
        try {
          success = await repayBorrowing(positionId, paymentAmount);
          
          if (success && position?.collateral) {
            console.log("✅ [CLOSE DIALOG] Borrowing repayment successful");
            setOperationDetails(`Empréstimo quitado. Colateral de ${formatDecimal(position.collateral.amount)} ${position.collateral.asset} liberado.`);
          } else if (!success) {
            console.error("❌ [CLOSE DIALOG] Borrowing repayment failed - no specific error");
            setError("Não foi possível processar o pagamento. Verifique seu saldo.");
          }
        } catch (repayError) {
          console.error("❌ [CLOSE DIALOG] Borrowing repayment error:", repayError);
          setError(`Erro no pagamento: ${repayError instanceof Error ? repayError.message : 'Erro desconhecido'}`);
        }
      }
      
      if (success) {
        console.log("✅ [CLOSE DIALOG] Operation successful, closing dialog");
        setTimeout(() => {
          onOpenChange(false);
        }, 1500); // Show success message for 1.5 seconds before closing
      }
    } catch (error) {
      console.error("❌ [CLOSE DIALOG] General error during operation:", error);
      setError(`Ocorreu um erro ao processar sua solicitação: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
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
