
import { useState, useEffect } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { getTokenLiquidity } from "@/services/crypto/lending";
import { formatDecimal } from "@/lib/utils";
import { validateFinancialBalance, generateBalanceErrorMessage } from "@/utils/financialValidation";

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
  
  // Use centralized validation system
  const balanceValidation = type === "borrowing" 
    ? validateFinancialBalance(availableBalance, totalAmount, "close_position_balance")
    : { isValid: true, withinTolerance: true, difference: 0, details: { available: "", required: "", difference: "", tolerance: 0 } };
  
  const hasSufficientBalance = type === "borrowing" ? balanceValidation.isValid : true;
  
  console.log("🔍 [CLOSE DIALOG] Enhanced centralized balance validation:", {
    type,
    symbol,
    positionId: position?.id,
    totalAmount: formatDecimal(totalAmount),
    availableBalance: formatDecimal(availableBalance),
    hasSufficientBalance,
    withinTolerance: balanceValidation.withinTolerance,
    validationDetails: balanceValidation.details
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
        // Enhanced validation with centralized system
        if (!balanceValidation.isValid) {
          console.warn("⚠️ [CLOSE DIALOG] Insufficient user balance for repayment:", {
            availableBalance: formatDecimal(availableBalance),
            totalAmount: formatDecimal(totalAmount),
            withinTolerance: balanceValidation.withinTolerance,
            validationDetails: balanceValidation.details
          });
          
          // Generate enhanced error message
          const errorMessage = generateBalanceErrorMessage(symbol, balanceValidation, true);
          setError(errorMessage);
          setLoading(false);
          return;
        }
        
        console.log("💳 [CLOSE DIALOG] Processing borrowing repayment:", { 
          positionId, 
          totalAmount: formatDecimal(totalAmount), 
          availableBalance: formatDecimal(availableBalance),
          balanceCheck: hasSufficientBalance,
          withinTolerance: balanceValidation.withinTolerance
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

  // Enhanced validation for proceed capability using centralized system
  const canProceed = (type === "lending" && hasEnoughLiquidity) || 
                    (type === "borrowing" && (balanceValidation.isValid || balanceValidation.withinTolerance));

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
