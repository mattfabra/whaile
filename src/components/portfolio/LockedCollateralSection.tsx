
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lock } from "lucide-react";
import { collateralManagementService, LockedCollateral } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { fmtBRL, fmtUSD } from "@/utils/moneyDisplay";
import { useLanguage } from "@/contexts/LanguageContext";

// Helper function to format crypto amounts with dynamic precision
const formatCryptoAmount = (amount: number): string => {
  // For very small amounts, show more decimals
  if (amount < 0.001) {
    return amount.toFixed(8);
  } else if (amount < 1) {
    return amount.toFixed(6);
  } else if (amount < 100) {
    return amount.toFixed(4);
  } else {
    return amount.toFixed(2);
  }
};

export const LockedCollateralSection: React.FC = () => {  const { t } = useLanguage();

  const { prices } = useCryptoPrices();
  const { rate } = useUsdBrlRate();
  const lockedCollateral = collateralManagementService.getAllLockedCollateral();

  if (lockedCollateral.length === 0) {
    return null;
  }

  const totalLockedValue = collateralManagementService.getTotalLockedValue(prices);
  const badgeLabel = rate
    ? `${fmtBRL(totalLockedValue * rate)} (${fmtUSD(totalLockedValue)})`
    : fmtUSD(totalLockedValue);

  return (
    <Card className="bg-card shadow-md border-orange-800/20 mt-4">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center">
            <Lock className="h-4 w-4 mr-2 text-warning" />
            {t("portfolio.lockedCollateral")}
          </CardTitle>
          <Badge className="bg-warning/20 text-warning hover:bg-warning/30">
            {badgeLabel}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {lockedCollateral.map((collateral) => (
            <LockedCollateralItem key={collateral.positionId} collateral={collateral} />
          ))}
        </div>
        <div className="mt-3 p-2 bg-warning/10 rounded-md">
          <p className="text-xs text-warning">
 Este valor está bloqueado como garantia dos seus empréstimos ativos e será automaticamente liberado quando você quitar os empréstimos.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

interface LockedCollateralItemProps {
  collateral: LockedCollateral;
}

const LockedCollateralItem: React.FC<LockedCollateralItemProps> = ({ collateral }) => {
  const { t } = useLanguage();
  return (
    <div className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
      <div className="flex items-center space-x-3">
        <div className="w-2 h-2 bg-warning rounded-full" />
        <div>
          <div className="font-medium text-sm">
            {formatCryptoAmount(collateral.amount)} {collateral.asset}
          </div>
          <div className="text-xs text-muted-foreground">
            {t("portfolio.loanLabel")}: {formatCryptoAmount(collateral.borrowedAmount)} {collateral.borrowedAsset}
          </div>
        </div>
      </div>
    </div>
  );
};
