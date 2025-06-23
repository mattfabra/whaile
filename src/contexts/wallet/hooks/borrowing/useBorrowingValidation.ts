
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { 
  calculateRequiredCollateral,
  FIXED_LTV_RATIO
} from "@/services/crypto/ltvService";
import { useToast } from "@/hooks/use-toast";
import { collateralManagementService } from "./collateralManagementService";
import { formatDecimal } from "@/lib/utils";
import { validateFinancialBalance, generateBalanceErrorMessage } from "@/utils/financialValidation";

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
    
    // Use centralized validation for collateral requirements
    const collateralValidation = validateFinancialBalance(
      collateralAmount, 
      minRequiredCollateral, 
      "collateral_requirement"
    );
    
    console.log("💎 [BORROWING] Collateral validation:", {
      asset,
      amount,
      collateralAsset,
      collateralProvided: collateralAmount,
      collateralRequired: minRequiredCollateral,
      ltvRatio: FIXED_LTV_RATIO,
      isValid: collateralValidation.isValid,
      withinTolerance: collateralValidation.withinTolerance
    });
    
    if (!collateralValidation.isValid) {
      console.error("❌ [BORROWING] Insufficient collateral provided");
      
      const errorMessage = collateralValidation.withinTolerance 
        ? `Colateral aceito dentro da tolerância: ${formatDecimal(collateralAmount)} ${collateralAsset}`
        : `O colateral mínimo necessário é ${formatDecimal(minRequiredCollateral)} ${collateralAsset} (LTV de ${FIXED_LTV_RATIO * 100}%). Você forneceu apenas ${formatDecimal(collateralAmount)} ${collateralAsset}.`;
      
      toast({
        title: collateralValidation.withinTolerance ? "Colateral aceito" : "Colateral insuficiente",
        description: errorMessage,
        variant: collateralValidation.withinTolerance ? "default" : "destructive"
      });
      
      return { 
        isValid: collateralValidation.withinTolerance, 
        minRequired: minRequiredCollateral 
      };
    }
    
    console.log("✅ [BORROWING] Collateral validation passed");
    return { isValid: true, minRequired: minRequiredCollateral };
  };

  // Enhanced validation with centralized balance checking
  const validateCompleteOperation = (
    asset: string,
    amount: number,
    collateralAsset: string,
    collateralAmount: number,
    assets: any[]
  ): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];
    
    console.log("🔍 [BORROWING] Starting enhanced centralized validation:", {
      asset, amount, collateralAsset, collateralAmount
    });

    // 1. Check if amounts are valid
    if (!amount || amount <= 0) {
      errors.push("Quantidade do empréstimo deve ser maior que zero");
    }

    if (!collateralAmount || collateralAmount <= 0) {
      errors.push("Quantidade do colateral deve ser maior que zero");
    }

    // 2. Enhanced balance checking with centralized validation
    const userCollateralAsset = assets.find(a => a.symbol.toUpperCase() === collateralAsset.toUpperCase());
    const totalBalance = userCollateralAsset?.amount || 0;
    
    // Use the collateral management service to check available balance
    const availableBalance = collateralManagementService.getAvailableBalance(collateralAsset, totalBalance);
    const balanceValidation = validateFinancialBalance(
      availableBalance, 
      collateralAmount, 
      "borrowing_available_balance"
    );
    
    if (!balanceValidation.isValid) {
      const lockedAmount = collateralManagementService.getLockedAmount(collateralAsset);
      console.error("❌ [BORROWING] Insufficient available balance:", {
        shortfall: formatDecimal(collateralAmount - availableBalance),
        withinTolerance: balanceValidation.withinTolerance
      });
      
      if (balanceValidation.withinTolerance) {
        console.log("✅ [BORROWING] Balance accepted within tolerance");
      } else {
        const errorMessage = `Saldo disponível insuficiente de ${collateralAsset}. Total: ${formatDecimal(totalBalance)}, Já bloqueado: ${formatDecimal(lockedAmount)}, Disponível: ${formatDecimal(availableBalance)}, Necessário: ${formatDecimal(collateralAmount)}`;
        errors.push(errorMessage);
      }
    }

    // 3. Check collateral requirements with centralized validation
    if (prices.length > 0) {
      const collateralValidation = validateCollateral(asset, amount, collateralAsset, collateralAmount);
      if (!collateralValidation.isValid) {
        errors.push(`Colateral insuficiente. Mínimo necessário: ${formatDecimal(collateralValidation.minRequired)} ${collateralAsset}`);
      }
    } else {
      errors.push("Preços dos ativos não disponíveis");
    }

    const isValid = errors.length === 0 || balanceValidation.withinTolerance;
    
    console.log("🔍 [BORROWING] Enhanced centralized validation complete:", { 
      isValid, 
      errors,
      withinTolerance: balanceValidation.withinTolerance 
    });
    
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
