
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lock } from "lucide-react";
import { collateralManagementService, LockedCollateral } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

// Helper function to format values with exactly 2 decimal places
const formatValue = (amount: number): string => {
  return amount.toFixed(2);
};

export const LockedCollateralSection: React.FC = () => {
  const { prices } = useCryptoPrices();
  const lockedCollateral = collateralManagementService.getAllLockedCollateral();

  if (lockedCollateral.length === 0) {
    return null;
  }

  const totalLockedValue = collateralManagementService.getTotalLockedValue(prices);

  return (
    <Card className="bg-card shadow-md border-orange-800/20 mt-4">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center">
            <Lock className="h-4 w-4 mr-2 text-orange-500" />
            Colateral Bloqueado
          </CardTitle>
          <Badge className="bg-orange-500/20 text-orange-400 hover:bg-orange-500/30">
            ${formatValue(totalLockedValue)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {lockedCollateral.map((collateral) => (
            <LockedCollateralItem key={collateral.positionId} collateral={collateral} />
          ))}
        </div>
        <div className="mt-3 p-2 bg-orange-500/10 rounded-md">
          <p className="text-xs text-orange-400">
            💼 Este valor está bloqueado como garantia dos seus empréstimos ativos e será automaticamente liberado quando você quitar os empréstimos.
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
  return (
    <div className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
      <div className="flex items-center space-x-3">
        <div className="w-2 h-2 bg-orange-500 rounded-full" />
        <div>
          <div className="font-medium text-sm">
            {formatValue(collateral.amount)} {collateral.asset}
          </div>
          <div className="text-xs text-muted-foreground">
            Empréstimo: {formatValue(collateral.borrowedAmount)} {collateral.borrowedAsset}
          </div>
        </div>
      </div>
    </div>
  );
};
