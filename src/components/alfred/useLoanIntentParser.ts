import { useState, useEffect } from 'react';
import { validateEarlyBorrowingOperation } from '@/services/crypto/lending/validation/earlyBorrowingValidation';
import { Asset } from "@/types/wallet";

interface LoanIntent {
  borrowAsset: string;
  borrowAmount: number;
  collateralAsset?: string;
  collateralAmount?: number;
  validationResult?: {
    canProceed: boolean;
    message?: string;
  };
}

export const useLoanIntentParser = (inputValue: string, userAssets?: Asset[]): LoanIntent | null => {
  const [intent, setIntent] = useState<LoanIntent | null>(null);

  useEffect(() => {
    const parseIntent = (text: string): LoanIntent | null => {
      const lowerText = text.toLowerCase().trim();
      
      // Check if it's a borrowing intent - enhanced pattern matching
      const isBorrowing = lowerText.includes('tomar emprestado') || 
                         lowerText.includes('pegar emprestado') || 
                         lowerText.includes('pedir emprestado') || 
                         lowerText.includes('toma emprestado') || // common typo
                         lowerText.includes('pega emprestado') || // common typo  
                         lowerText.includes('tomar emprestimo') || // without accent
                         lowerText.includes('pegar emprestimo') || // without accent
                         lowerText.includes('borrow') ||
                         lowerText.includes('solicitar empréstimo') ||
                         lowerText.includes('fazer empréstimo') ||
                         lowerText.includes('tomar um empréstimo') ||
                         lowerText.includes('preciso de empréstimo') ||
                         lowerText.includes('quero emprestado') ||
                         lowerText.includes('emprestar para mim') ||
                         lowerText.includes('tomar') && (lowerText.includes('sol') || lowerText.includes('eth') || lowerText.includes('btc') || lowerText.includes('usdt') || lowerText.includes('usdc')) ||
                         (lowerText.includes('emprestar') && (lowerText.includes('de') || lowerText.includes('preciso')));
      
      if (!isBorrowing) return null;

      // Regex patterns to extract amounts and assets
      const patterns = {
        // "tomar emprestado 2 SOL com USDT" - matches without amount for collateral
        borrowWithCollateralAsset: /(?:tomar emprestado|pegar emprestado|borrow)\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10})\s+com\s+([A-Z]{2,10})/i,
        // "tomar emprestado 2 SOL com 1000 USDT"
        borrowWithCollateral: /(?:tomar emprestado|pegar emprestado|borrow)\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10})(?:\s+com(?:\s+colateral)?\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10}))?/i,
        // "2 SOL com colateral 1000 USDT"
        amountWithCollateral: /(\d+(?:\.\d+)?)\s+([A-Z]{2,10})(?:\s+com(?:\s+colateral)?\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10}))?/i,
      };

      for (const [patternName, regex] of Object.entries(patterns)) {
        const match = text.match(regex);
        if (match) {
          // Handle the new pattern for "tomar emprestado X TOKEN com TOKEN" 
          if (patternName === 'borrowWithCollateralAsset') {
            const [, borrowAmountStr, borrowAsset, collateralAsset] = match;
            const borrowAmount = parseFloat(borrowAmountStr);
            if (isNaN(borrowAmount) || borrowAmount <= 0) continue;

            const result: LoanIntent = {
              borrowAsset: borrowAsset.toUpperCase(),
              borrowAmount,
              collateralAsset: collateralAsset.toUpperCase(),
              // No collateralAmount - will be calculated in dialog
            };

            // Perform early validation if user assets are available
            if (userAssets && userAssets.length > 0) {
              const validation = validateEarlyBorrowingOperation(
                result.borrowAsset,
                result.borrowAmount,
                result.collateralAsset,
                userAssets
              );
              result.validationResult = {
                canProceed: validation.canProceed,
                message: validation.message
              };
            }

            return result;
          }
          
          // Handle existing patterns
          const [, borrowAmountStr, borrowAsset, collateralAmountStr, collateralAsset] = match;
          
          const borrowAmount = parseFloat(borrowAmountStr);
          if (isNaN(borrowAmount) || borrowAmount <= 0) continue;

          const result: LoanIntent = {
            borrowAsset: borrowAsset.toUpperCase(),
            borrowAmount
          };

          if (collateralAmountStr && collateralAsset) {
            const collateralAmount = parseFloat(collateralAmountStr);
            if (!isNaN(collateralAmount) && collateralAmount > 0) {
              result.collateralAsset = collateralAsset.toUpperCase();
              result.collateralAmount = collateralAmount;

              // Perform early validation if user assets are available
              if (userAssets && userAssets.length > 0) {
                const validation = validateEarlyBorrowingOperation(
                  result.borrowAsset,
                  result.borrowAmount,
                  result.collateralAsset,
                  userAssets
                );
                result.validationResult = {
                  canProceed: validation.canProceed,
                  message: validation.message
                };
              }
            }
          }

          return result;
        }
      }

      return null;
    };

    const newIntent = parseIntent(inputValue);
    setIntent(newIntent);
  }, [inputValue, userAssets]);

  return intent;
};