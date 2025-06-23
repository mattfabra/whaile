
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { 
  calculateRequiredCollateral,
  FIXED_LTV_RATIO
} from "@/services/crypto/ltvService";
import { useToast } from "@/hooks/use-toast";
import { collateralManagementService } from "./collateralManagementService";
import { hasEnoughBalanceForLending, formatDecimal } from "@/lib/utils";

export const useBorrowingValidation = () => {
  const { prices } = useCryptoPrices();
  const { toast } = useToast();

  const validateCollateral = (
    asset: string,
    amount: number,
    collateralAsset: string,
    collateralAmount: number
  ): { isValid: boolean; minRequired: number } => {
    if (prices.length === 0) {
      console.error("❌ [BORROWING] No price data available");
      toast({
        title: "Erro ao processar",
        description: "Não foi possível obter os preços dos ativos.",
        variant: "destructive",
      });
      return { isValid: false, minRequired: 0 };
    }
    
    const minRequiredCollateral = calculateRequiredCollateral(
      asset,
      amount,
      collateralAsset,
      prices
    );
    
    console.log("💎 [BORROWING] Collateral validation:", {
      asset,
      amount,
      collateralAsset,
      collateralProvided: collateralAmount,
      collateralRequired: minRequiredCollateral,
      ltvRatio: FIXED_LTV_RATIO,
      isValid: collateralAmount >= minRequiredCollateral
    });
    
    if (collateralAmount < minRequiredCollateral) {
      console.error("❌ [BORROWING] Insufficient collateral provided");
      toast({
        title: "Colateral insuficiente",
        description: `O colateral mínimo necessário é ${formatDecimal(minRequiredCollateral)} ${collateralAsset} (LTV de ${FIXED_LTV_RATIO * 100}%). Você forneceu apenas ${formatDecimal(collateralAmount)} ${collateralAsset}.`,
        variant: "destructive"
      });
      return { isValid: false, minRequired: minRequiredCollateral };
    }
    
    console.log("✅ [BORROWING] Collateral validation passed");
    return { isValid: true, minRequired: minRequiredCollateral };
  };

  // Enhanced validation with improved balance checking using standardized tolerance
  const validateCompleteOperation = (
    asset: string,
    amount: number,
    collateralAsset: string,
    collateralAmount: number,
    assets: any[]
  ): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];
    
    console.log("🔍 [BORROWING] Starting enhanced validation:", {
      asset, amount, collateralAsset, collateralAmount
    });

    // 1. Check if amounts are valid
    if (!amount || amount <= 0) {
      errors.push("Quantidade do empréstimo deve ser maior que zero");
    }

    if (!collateralAmount || collateralAmount <= 0) {
      errors.push("Quantidade do colateral deve ser maior que zero");
    }

    // 2. Enhanced balance checking with consistent tolerance
    const userCollateralAsset = assets.find(a => a.symbol.toUpperCase() === collateralAsset.toUpperCase());
    const totalBalance = userCollateralAsset?.amount || 0;
    
    // Use the collateral management service to check available balance
    const availableBalance = collateralManagementService.getAvailableBalance(collateralAsset, totalBalance);
    const hasEnoughAvailable = hasEnoughBalanceForLending(availableBalance, collateralAmount);
    
    console.log("💰 [BORROWING] Enhanced available balance check:", {
      collateralAsset,
      totalBalance: formatDecimal(totalBalance),
      alreadyLocked: formatDecimal(collateralManagementService.getLockedAmount(collateralAsset)),
      availableBalance: formatDecimal(availableBalance),
      requiredAmount: formatDecimal(collateralAmount),
      hasEnoughAvailable,
      tolerance: "1e-6"
    });
    
    if (!hasEnoughAvailable) {
      const lockedAmount = collateralManagementService.getLockedAmount(collateralAsset);
      const shortfall = collateralAmount - availableBalance;
      console.error("❌ [BORROWING] Insufficient available balance:", {
        shortfall: formatDecimal(shortfall),
        tolerance: "1e-6"
      });
      errors.push(`Saldo disponível insuficiente de ${collateralAsset}. Total: ${formatDecimal(totalBalance)}, Já bloqueado: ${formatDecimal(lockedAmount)}, Disponível: ${formatDecimal(availableBalance)}, Necessário: ${formatDecimal(collateralAmount)}`);
    }

    // 3. Check collateral requirements
    if (prices.length > 0) {
      const collateralValidation = validateCollateral(asset, amount, collateralAsset, collateralAmount);
      if (!collateralValidation.isValid) {
        errors.push(`Colateral insuficiente. Mínimo necessário: ${formatDecimal(collateralValidation.minRequired)} ${collateralAsset}`);
      }
    } else {
      errors.push("Preços dos ativos não disponíveis");
    }

    const isValid = errors.length === 0;
    
    console.log("🔍 [BORROWING] Enhanced validation complete:", { isValid, errors });
    
    if (!isValid) {
      toast({
        title: "Validação falhou",
        description: errors.join(". "),
        variant: "destructive"
      });
    }

    return { isValid, errors };
  };

  return {
    validateCollateral,
    validateCompleteOperation,
    prices
  };
};
