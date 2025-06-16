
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
      provided: collateralAmount,
      required: minRequiredCollateral,
      ltvRatio: FIXED_LTV_RATIO,
      sufficient: collateralAmount >= minRequiredCollateral
    });
    
    if (collateralAmount < minRequiredCollateral) {
      console.error("❌ [BORROWING] Insufficient collateral");
      toast({
        title: "Colateral insuficiente",
        description: `O colateral mínimo necessário é ${minRequiredCollateral.toFixed(6)} ${collateralAsset} (LTV de ${FIXED_LTV_RATIO * 100}%).`,
        variant: "destructive"
      });
      return { isValid: false, minRequired: minRequiredCollateral };
    }
    
    return { isValid: true, minRequired: minRequiredCollateral };
  };

  return {
    validateCollateral,
    prices
  };
};
