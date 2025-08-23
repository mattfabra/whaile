import React from 'react';
import { Card } from '@/components/ui/card';
import { Lock } from 'lucide-react';
import { calculateCollateralOptionsForUser } from '@/services/crypto/ltvService';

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

  // Use the new function to calculate collateral options based on user's assets
  const collateralOptions = calculateCollateralOptionsForUser(
    intent.borrowAsset,
    intent.borrowAmount,
    userAssets,
    prices.map(p => ({ ...p, name: '', change24h: 0, volume24h: 0, marketCap: 0, lastUpdated: '' }))
  );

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