
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { 
  calculateRequiredCollateral,
  FIXED_LTV_RATIO
} from "@/services/crypto/ltvService";
import { useToast } from "@/hooks/use-toast";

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
        description: `O colateral mínimo necessário é ${minRequiredCollateral.toFixed(6)} ${collateralAsset} (LTV de ${FIXED_LTV_RATIO * 100}%). Você forneceu apenas ${collateralAmount.toFixed(6)} ${collateralAsset}.`,
        variant: "destructive"
      });
      return { isValid: false, minRequired: minRequiredCollateral };
    }
    
    console.log("✅ [BORROWING] Collateral validation passed");
    return { isValid: true, minRequired: minRequiredCollateral };
  };

  // NEW: Comprehensive validation that checks everything before any operations
  // Now accepts assets as parameter instead of using useWallet
  const validateCompleteOperation = (
    asset: string,
    amount: number,
    collateralAsset: string,
    collateralAmount: number,
    assets: any[] // Pass assets as parameter to avoid circular dependency
  ): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];
    
    console.log("🔍 [BORROWING] Starting comprehensive validation:", {
      asset, amount, collateralAsset, collateralAmount
    });

    // 1. Check if amounts are valid
    if (!amount || amount <= 0) {
      errors.push("Quantidade do empréstimo deve ser maior que zero");
    }

    if (!collateralAmount || collateralAmount <= 0) {
      errors.push("Quantidade do colateral deve ser maior que zero");
    }

    // 2. Check if user has enough collateral
    const userCollateralAsset = assets.find(a => a.symbol.toUpperCase() === collateralAsset.toUpperCase());
    if (!userCollateralAsset) {
      errors.push(`Você não possui ${collateralAsset} na sua carteira`);
    } else if (userCollateralAsset.amount < collateralAmount) {
      errors.push(`Saldo insuficiente de ${collateralAsset}. Disponível: ${userCollateralAsset.amount}, Necessário: ${collateralAmount}`);
    }

    // 3. Check collateral requirements
    if (prices.length > 0) {
      const collateralValidation = validateCollateral(asset, amount, collateralAsset, collateralAmount);
      if (!collateralValidation.isValid) {
        errors.push(`Colateral insuficiente. Mínimo necessário: ${collateralValidation.minRequired.toFixed(6)} ${collateralAsset}`);
      }
    } else {
      errors.push("Preços dos ativos não disponíveis");
    }

    const isValid = errors.length === 0;
    
    console.log("🔍 [BORROWING] Validation complete:", { isValid, errors });
    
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
