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
    <Card className="mx-4 mb-3 p-4 bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/50">
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span className="font-medium text-sm text-blue-900 dark:text-blue-100">
            💰 Para tomar <strong>{intent.borrowAmount} {intent.borrowAsset}</strong> 
            <span className="text-blue-700 dark:text-blue-300 ml-1">
              (~${borrowValueUSD.toLocaleString('pt-BR', { maximumFractionDigits: 0 })})
            </span>, você precisa de colateral:
          </span>
        </div>

        {/* Collateral Options */}
        <div className="space-y-2">
          {collateralOptions.slice(0, 3).map((option) => (
            <div
              key={option.asset}
              className={cn(
                "flex items-center justify-between p-3 rounded-lg border text-sm font-medium",
                option.hasSufficient 
                  ? "bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-700/50 dark:text-emerald-200" 
                  : "bg-orange-50 border-orange-300 text-orange-800 dark:bg-orange-950/30 dark:border-orange-700/50 dark:text-orange-200"
              )}
            >
              <div className="flex items-center gap-3">
                <CryptoLogo symbol={option.asset} className="w-5 h-5" />
                <div className="flex flex-col">
                  <span className="font-semibold">{option.asset}</span>
                  <span className="text-xs opacity-75">
                    LTV {option.ltv.toFixed(0)}% • Precisa mínimo
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 text-right">
                <div className="flex flex-col">
                  <span className="font-mono font-bold">
                    {option.requiredAmount.toFixed(4)} {option.asset}
                  </span>
                  <span className="text-xs opacity-75">
                    ~${option.requiredValueUSD.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}
                  </span>
                </div>
                {option.hasSufficient ? (
                  <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Validation Status */}
        {intent.collateralAsset && intent.collateralAmount && (
          <div className={cn(
            "flex items-center gap-2 p-2 rounded-lg text-sm",
            validationStatus === 'valid' 
              ? "bg-green-50 border border-green-200 text-green-800 dark:bg-green-950/20 dark:border-green-800/30 dark:text-green-400"
              : "bg-red-50 border border-red-200 text-red-800 dark:bg-red-950/20 dark:border-red-800/30 dark:text-red-400"
          )}>
            {validationStatus === 'valid' ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            <span>{validationMessage}</span>
          </div>
        )}

        {/* Quick tip */}
        <div className="text-xs text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
          💡 <strong>Dica:</strong> Stablecoins (USDT/USDC) têm menor exigência de colateral devido ao menor risco.
        </div>
      </div>
    </Card>
  );
};