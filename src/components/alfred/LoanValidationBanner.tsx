import React from 'react';
import { Card } from '@/components/ui/card';
import { AlertCircle, CheckCircle, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ASSET_RISK_FACTORS, calculateRequiredCollateral } from '@/services/crypto/ltvService';
import { CryptoLogo } from '@/components/common/CryptoLogo';

interface LoanIntent {
  borrowAsset: string;
  borrowAmount: number;
  collateralAsset?: string;
  collateralAmount?: number;
}

interface SimplePrice {
  symbol: string;
  price: number;
}

interface LoanValidationBannerProps {
  intent: LoanIntent | null;
  prices: SimplePrice[];
  userAssets: { symbol: string; amount: number }[];
}

export const LoanValidationBanner: React.FC<LoanValidationBannerProps> = ({ 
  intent, 
  prices, 
  userAssets 
}) => {
  if (!intent || !intent.borrowAsset || !intent.borrowAmount) return null;

  const borrowPrice = prices.find(p => p.symbol === intent.borrowAsset)?.price || 0;
  const borrowValueUSD = intent.borrowAmount * borrowPrice;

  // Calculate requirements for different collateral options
  const collateralOptions = Object.keys(ASSET_RISK_FACTORS)
    .filter(asset => {
      const userAsset = userAssets.find(ua => ua.symbol === asset);
      return userAsset && userAsset.amount > 0;
    })
    .map(asset => {
      const ltv = ASSET_RISK_FACTORS[asset];
      const requiredAmount = calculateRequiredCollateral(
        intent.borrowAsset,
        intent.borrowAmount,
        asset,
        prices.map(p => ({ ...p, name: '', change24h: 0, volume24h: 0, marketCap: 0, lastUpdated: '' }))
      );
      const userBalance = userAssets.find(ua => ua.symbol === asset)?.amount || 0;
      const price = prices.find(p => p.symbol === asset)?.price || 0;
      
      return {
        asset,
        ltv: ltv * 100,
        requiredAmount,
        requiredValueUSD: requiredAmount * price,
        userBalance,
        hasSufficient: userBalance >= requiredAmount
      };
    })
    .sort((a, b) => a.requiredAmount - b.requiredAmount);

  // Check if user provided specific collateral
  let validationStatus: 'valid' | 'insufficient' | 'invalid' = 'valid';
  let validationMessage = '';

  if (intent.collateralAsset && intent.collateralAmount) {
    const requiredCollateral = calculateRequiredCollateral(
      intent.borrowAsset,
      intent.borrowAmount,
      intent.collateralAsset,
      prices.map(p => ({ ...p, name: '', change24h: 0, volume24h: 0, marketCap: 0, lastUpdated: '' }))
    );
    
    const userBalance = userAssets.find(ua => ua.symbol === intent.collateralAsset)?.amount || 0;
    
    if (intent.collateralAmount < requiredCollateral) {
      validationStatus = 'insufficient';
      validationMessage = `Colateral insuficiente. Você precisa de pelo menos ${requiredCollateral.toFixed(4)} ${intent.collateralAsset}.`;
    } else if (userBalance < intent.collateralAmount) {
      validationStatus = 'insufficient';
      validationMessage = `Saldo insuficiente. Você tem apenas ${userBalance.toFixed(4)} ${intent.collateralAsset}.`;
    } else {
      validationStatus = 'valid';
      validationMessage = `✅ Colateral suficiente para o empréstimo.`;
    }
  }

  return (
    <Card className="mx-4 mb-3 p-4 bg-muted border border-red-500 shadow-lg">
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-red-500" />
          <span className="font-medium text-sm text-foreground">
            💰 Para tomar <strong>{intent.borrowAmount} {intent.borrowAsset}</strong> 
            <span className="text-muted-foreground ml-1">
              (~${borrowValueUSD.toLocaleString('pt-BR', { maximumFractionDigits: 0 })})
            </span>, você precisa de colateral:
          </span>
        </div>

        {/* Simplified Collateral Requirements */}
        <div className="space-y-1 pl-6">
          {collateralOptions.map((option) => (
            <div key={option.asset} className="text-sm font-medium text-foreground">
              <span className="text-red-500 font-semibold">{option.asset}:</span> {option.requiredAmount.toFixed(0)} {option.asset}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};