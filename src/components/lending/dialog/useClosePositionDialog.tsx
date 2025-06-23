
import { useState, useEffect } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { getTokenLiquidity } from "@/services/crypto/lending";
import { hasEnoughBalanceForLending, formatDecimal, isEqualWithTolerance } from "@/lib/utils";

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
  
  // Enhanced balance calculation for all currencies with consistent logic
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
  const hasSufficientBalance = type === "borrowing" ? hasEnoughBalanceForLending(availableBalance, totalAmount) : true;
  
  console.log("🔍 [CLOSE DIALOG] Enhanced balance validation:", {
    type,
    symbol,
    positionId: position?.id,
    totalAmount: formatDecimal(totalAmount),
    availableBalance: formatDecimal(availableBalance),
    hasSufficientBalance,
    balanceDifference: formatDecimal(availableBalance - totalAmount),
    tolerance: "1e-6 (enhanced)",
    withinTolerance: Math.abs(availableBalance - totalAmount) <= 1e-6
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
        // Enhanced validation with tolerance check
        const tolerance = 1e-6;
        const shortfall = totalAmount - availableBalance;
        
        if (!hasSufficientBalance && Math.abs(shortfall) > tolerance) {
          console.warn("⚠️ [CLOSE DIALOG] Insufficient user balance for repayment:", {
            availableBalance: formatDecimal(availableBalance),
            totalAmount: formatDecimal(totalAmount),
            shortfall: formatDecimal(shortfall),
            tolerance
          });
          setError(`Saldo insuficiente para quitar este empréstimo. Necessário: ${formatDecimal(totalAmount)} ${symbol}. Disponível: ${formatDecimal(availableBalance)} ${symbol}. Faltam: ${formatDecimal(Math.abs(shortfall))} ${symbol}.`);
          setLoading(false);
          return;
        }
        
        console.log("💳 [CLOSE DIALOG] Processing borrowing repayment:", { 
          positionId, 
          totalAmount: formatDecimal(totalAmount), 
          availableBalance: formatDecimal(availableBalance),
          balanceCheck: hasSufficientBalance,
          tolerance: "1e-6 (enhanced)"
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

  // Enhanced validation for proceed capability
  const canProceed = (type === "lending" && hasEnoughLiquidity) || 
                    (type === "borrowing" && (hasSufficientBalance || Math.abs(totalAmount - availableBalance) <= 1e-6));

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
