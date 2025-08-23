import React from 'react';
import { Card } from '@/components/ui/card';
import { AlertCircle, CheckCircle, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ASSET_RISK_FACTORS, calculateRequiredCollateral } from '@/services/crypto/ltvService';
import { CryptoLogo } from '@/components/common/CryptoLogo';
import { formatCryptoBalanceSimple } from '@/utils/cryptoFormatters';

interface LoanIntent {
  borrowAsset: string;
  borrowAmount: number;
  collateralAsset?: string;
  collateralAmount?: number;
  isOperation: boolean; // true for operations, false for status queries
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
  if (!intent || !intent.borrowAsset) return null;

  // Use the specified amount - don't show banner without proper amount
  const borrowAmount = intent.borrowAmount;
  if (!borrowAmount || borrowAmount <= 0) return null;
  
  const borrowPrice = prices.find(p => p.symbol === intent.borrowAsset)?.price || 0;
  if (borrowPrice <= 0) return null;
  
  const borrowValueUSD = borrowAmount * borrowPrice;

  // Calculate requirements for different collateral options (only show tokens user has)
  const collateralOptions = userAssets
    .filter(userAsset => userAsset.amount > 0 && ASSET_RISK_FACTORS[userAsset.symbol])
    .map(userAsset => {
      const asset = userAsset.symbol;
      const requiredAmount = calculateRequiredCollateral(
        intent.borrowAsset,
        borrowAmount,
        asset,
        prices.map(p => ({ ...p, name: '', change24h: 0, volume24h: 0, marketCap: 0, lastUpdated: '' }))
      );
      
      console.log(`Calculating collateral for ${asset}:`, {
        borrowAsset: intent.borrowAsset,
        borrowAmount,
        borrowValueUSD: borrowValueUSD,
        requiredAmount,
        userBalance: userAsset.amount,
        ltv: ASSET_RISK_FACTORS[asset]
      });
      
      return {
        asset,
        requiredAmount,
        userBalance: userAsset.amount,
        hasSufficient: userAsset.amount >= requiredAmount
      };
    })
    .filter(option => option.requiredAmount > 0) // Filter out invalid calculations
    .sort((a, b) => a.requiredAmount - b.requiredAmount);

  // Check if user provided specific collateral - strict validation
  let validationStatus: 'valid' | 'insufficient' | 'invalid' = 'insufficient';
  let validationMessage = '';
  let hasValidCollateral = false;

  if (intent.collateralAsset && intent.collateralAmount) {
    const requiredCollateral = calculateRequiredCollateral(
      intent.borrowAsset,
      borrowAmount,
      intent.collateralAsset,
      prices.map(p => ({ ...p, name: '', change24h: 0, volume24h: 0, marketCap: 0, lastUpdated: '' }))
    );
    
    const userBalance = userAssets.find(ua => ua.symbol === intent.collateralAsset)?.amount || 0;
    
    if (intent.collateralAmount < requiredCollateral) {
      validationStatus = 'insufficient';
      validationMessage = `Colateral insuficiente. Ajuste o valor para continuar. Mínimo necessário: ${formatCryptoBalanceSimple(requiredCollateral)} ${intent.collateralAsset}`;
    } else if (userBalance < intent.collateralAmount) {
      validationStatus = 'insufficient';
      validationMessage = `Saldo insuficiente. Você tem apenas ${formatCryptoBalanceSimple(userBalance)} ${intent.collateralAsset} disponível.`;
    } else {
      validationStatus = 'valid';
      validationMessage = `✅ Colateral suficiente para o empréstimo.`;
      hasValidCollateral = true;
    }
  }

  // Hide banner if valid collateral is provided (let confirmation dialog appear)
  if (hasValidCollateral) return null;

  return (
    <Card className="mx-4 mb-3 p-4 bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/50">
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span className="font-medium text-sm text-blue-900 dark:text-blue-100">
            💰 Para tomar <strong>{borrowAmount} {intent.borrowAsset}</strong> 
            <span className="text-blue-700 dark:text-blue-300 ml-1">
              (~${borrowValueUSD.toLocaleString('pt-BR', { maximumFractionDigits: 0 })})
            </span>, você precisa de colateral:
          </span>
        </div>

        {/* Collateral Options - Show minimum required */}
        <div className="space-y-1">
          {collateralOptions.slice(0, 3).map((option) => (
            <div
              key={option.asset}
              className={cn(
                "flex items-center justify-between p-3 rounded-lg text-sm border-2",
                option.hasSufficient 
                  ? "bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-600/50 dark:text-emerald-100" 
                  : "bg-red-50 border-red-300 text-red-900 dark:bg-red-950/40 dark:border-red-600/50 dark:text-red-100"
              )}
            >
              <div className="flex items-center gap-2">
                <CryptoLogo symbol={option.asset} className="w-5 h-5" />
                <span className="font-bold">{option.asset}:</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-base">
                  {formatCryptoBalanceSimple(option.requiredAmount)} {option.asset}
                </span>
                {option.hasSufficient ? (
                  <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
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
      </div>
    </Card>
  );
};