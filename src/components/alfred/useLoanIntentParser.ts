import { useState, useEffect } from 'react';

interface LoanIntent {
  borrowAsset: string;
  borrowAmount: number;
  collateralAsset?: string;
  collateralAmount?: number;
  isOperation: boolean; // true for operations, false for status queries
}

export const useLoanIntentParser = (inputValue: string): LoanIntent | null => {
  const [intent, setIntent] = useState<LoanIntent | null>(null);

  useEffect(() => {
    const parseIntent = (text: string): LoanIntent | null => {
      const lowerText = text.toLowerCase().trim();
      
      // Check if it's a status query first
      const isStatusQuery = lowerText.includes('meus empréstimos') ||
                           lowerText.includes('status de empréstimos') ||
                           lowerText.includes('quanto tenho emprestado') ||
                           lowerText.includes('empréstimos ativos') ||
                           lowerText.includes('posições de empréstimo') ||
                           (lowerText.includes('empréstimo') && (lowerText.includes('status') || lowerText.includes('situação')));
      
      // Check if it's a borrowing operation intent
      const isBorrowingOperation = lowerText.includes('tomar emprestado') || 
                                 lowerText.includes('pegar emprestado') || 
                                 lowerText.includes('pedir emprestado') || 
                                 lowerText.includes('borrow') ||
                                 lowerText.includes('solicitar empréstimo') ||
                                 lowerText.includes('fazer empréstimo') ||
                                 lowerText.includes('tomar um empréstimo') ||
                                 lowerText.includes('preciso de empréstimo') ||
                                 lowerText.includes('quero pegar') ||
                                 lowerText.includes('quero tomar') ||
                                 (lowerText.includes('emprestar') && (lowerText.includes('de') || lowerText.includes('preciso')));
      
      // If it's a status query, return early with no parsing
      if (isStatusQuery && !isBorrowingOperation) return null;
      
      if (!isBorrowingOperation && !isStatusQuery) return null;

      // Priority: if phrase contains quantity + token + collateral, it's always operation
      const hasQuantityAndToken = /\d+(?:\.\d+)?\s+[A-Z]{2,10}/i.test(text);
      const hasCollateralMention = lowerText.includes('colateral') || lowerText.includes('com ') || lowerText.includes('colocando');
      
      const isOperation = isBorrowingOperation && hasQuantityAndToken;
      
      if (!isOperation) return null;

      // Regex patterns to extract amounts and assets
      const patterns = {
        // "tomar emprestado 2 SOL com 1000 USDT"
        borrowWithCollateral: /(?:tomar emprestado|pegar emprestado|quero pegar|quero tomar|borrow)\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10})(?:\s+com(?:\s+colateral)?\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10}))?/i,
        // "2 SOL com colateral 1000 USDT"
        amountWithCollateral: /(\d+(?:\.\d+)?)\s+([A-Z]{2,10})(?:\s+com(?:\s+colateral)?\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10}))?/i,
        // "emprestimo 2 SOL com 1000 USDT de colateral"
        loanWithCollateral: /(?:emprestimo|empréstimo)\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10})(?:\s+com\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10}))/i,
      };

      for (const [patternName, regex] of Object.entries(patterns)) {
        const match = text.match(regex);
        if (match) {
          const [, borrowAmountStr, borrowAsset, collateralAmountStr, collateralAsset] = match;
          
          const borrowAmount = parseFloat(borrowAmountStr);
          if (isNaN(borrowAmount) || borrowAmount <= 0) continue;

          const result: LoanIntent = {
            borrowAsset: borrowAsset.toUpperCase(),
            borrowAmount,
            isOperation: true
          };

          if (collateralAmountStr && collateralAsset) {
            const collateralAmount = parseFloat(collateralAmountStr);
            if (!isNaN(collateralAmount) && collateralAmount > 0) {
              result.collateralAsset = collateralAsset.toUpperCase();
              result.collateralAmount = collateralAmount;
            }
          }

          return result;
        }
      }

      return null;
    };

    const newIntent = parseIntent(inputValue);
    setIntent(newIntent);
  }, [inputValue]);

  return intent;
};