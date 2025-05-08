
import { useEffect } from "react";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { getAssetRiskFactor } from "@/services/crypto";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";

interface CollateralFormSectionProps {
  borrowAsset: string;
  borrowAmount: string;
  collateralAsset: string;
  collateralAmount: string;
  onCollateralAssetChange: (value: string) => void;
  onCollateralAmountChange: (value: string) => void;
}

export function CollateralFormSection({
  borrowAsset,
  borrowAmount,
  collateralAsset,
  collateralAmount,
  onCollateralAssetChange,
  onCollateralAmountChange
}: CollateralFormSectionProps) {
  const { assets } = useWallet();
  const { prices } = useCryptoPrices();
  
  // Get assets that can be used as collateral (exclude the one being borrowed)
  const collateralOptions = assets.filter(a => a.symbol !== borrowAsset && a.amount > 0);
  
  // Update collateral amount when collateral asset changes
  useEffect(() => {
    if (!collateralAsset || !borrowAmount || isNaN(parseFloat(borrowAmount))) {
      onCollateralAmountChange("");
      return;
    }
    
    const borrowAmountValue = parseFloat(borrowAmount);
    const selectedCollateral = assets.find(a => a.symbol === collateralAsset);
    
    if (!selectedCollateral) {
      onCollateralAmountChange("");
      return;
    }
    
    // Calculate required collateral based on risk factor
    const riskFactor = getAssetRiskFactor(collateralAsset);
    const borrowAssetPrice = prices.find(p => p.symbol === borrowAsset)?.price || 1;
    const collateralAssetPrice = prices.find(p => p.symbol === collateralAsset)?.price || 1;
    
    const borrowValue = borrowAmountValue * borrowAssetPrice;
    const requiredCollateralValue = borrowValue / riskFactor;
    const requiredCollateralAmount = requiredCollateralValue / collateralAssetPrice;
    
    // Ensure we don't exceed user's balance
    const maxCollateral = Math.min(requiredCollateralAmount * 1.05, selectedCollateral.amount);
    onCollateralAmountChange(formatStakingNumber(maxCollateral));
    
  }, [collateralAsset, borrowAmount, assets, borrowAsset, prices, onCollateralAmountChange]);
  
  const handleCollateralAssetChange = (value: string) => {
    onCollateralAssetChange(value);
  };
  
  const handleCollateralAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/,/g, ".");
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      onCollateralAmountChange(value);
    }
  };

  return (
    <>
      <div>
        <label className="text-sm font-medium">Selecione o colateral:</label>
        <Select value={collateralAsset} onValueChange={handleCollateralAssetChange}>
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="Selecione um ativo" />
          </SelectTrigger>
          <SelectContent>
            {collateralOptions.map((asset) => (
              <SelectItem key={asset.symbol} value={asset.symbol}>
                {asset.symbol} ({formatStakingNumber(asset.amount)})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      {collateralAsset && (
        <div>
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Quantidade de colateral:</label>
            <span className="text-xs text-muted-foreground">
              Disponível: {formatStakingNumber(assets.find(a => a.symbol === collateralAsset)?.amount || 0)} {collateralAsset}
            </span>
          </div>
          <Input
            type="text"
            value={collateralAmount}
            onChange={handleCollateralAmountChange}
            placeholder={`0 ${collateralAsset}`}
            className="mt-1"
          />
        </div>
      )}
    </>
  );
}
