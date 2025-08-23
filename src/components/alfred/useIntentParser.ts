import { useState, useEffect } from 'react';

interface BaseIntent {
  action: 'borrow' | 'swap' | 'stake' | 'lend';
  isOperation: boolean;
}

interface BorrowIntent extends BaseIntent {
  action: 'borrow';
  borrowAsset: string;
  borrowAmount: number;
  collateralAsset?: string;
  collateralAmount?: number;
}

interface SwapIntent extends BaseIntent {
  action: 'swap';
  fromAsset?: string;
  fromAmount?: number;
  toAsset?: string;
}

interface StakeIntent extends BaseIntent {
  action: 'stake';
  asset?: string;
  amount?: number;
  period?: number;
}

interface LendIntent extends BaseIntent {
  action: 'lend';
  asset?: string;
  amount?: number;
}

export type Intent = BorrowIntent | SwapIntent | StakeIntent | LendIntent;
export type { BorrowIntent, SwapIntent, StakeIntent, LendIntent };

export const useIntentParser = (inputValue: string): Intent | null => {
  const [intent, setIntent] = useState<Intent | null>(null);

  useEffect(() => {
    const parseIntent = (text: string): Intent | null => {
      const lowerText = text.toLowerCase().trim();
      
      // Borrow synonyms - comprehensive list
      const borrowSynonyms = [
        'tomar emprestado', 'pegar emprestado', 'pedir emprestado', 'borrow',
        'solicitar empréstimo', 'fazer empréstimo', 'tomar um empréstimo',
        'preciso de empréstimo', 'quero pegar', 'quero tomar', 'empréstimo',
        'emprestar de', 'preciso emprestar'
      ];
      
      // Swap synonyms
      const swapSynonyms = [
        'trocar', 'converter', 'swapar', 'mudar para', 'swap', 'exchange',
        'cambiar', 'transformar em', 'virar para'
      ];
      
      // Stake synonyms
      const stakeSynonyms = [
        'staking', 'alocar', 'colocar em staking', 'stake', 'fazer staking',
        'aplicar', 'investir', 'render'
      ];
      
      // Lend synonyms
      const lendSynonyms = [
        'emprestar', 'fornecer liquidez', 'lend', 'disponibilizar',
        'ceder', 'dar empréstimo'
      ];

      // Check for borrow intent
      const isBorrowOperation = borrowSynonyms.some(synonym => lowerText.includes(synonym));
      if (isBorrowOperation) {
        return parseBorrowIntent(text, lowerText);
      }

      // Check for swap intent
      const isSwapOperation = swapSynonyms.some(synonym => lowerText.includes(synonym));
      if (isSwapOperation) {
        return parseSwapIntent(text, lowerText);
      }

      // Check for stake intent
      const isStakeOperation = stakeSynonyms.some(synonym => lowerText.includes(synonym));
      if (isStakeOperation) {
        return parseStakeIntent(text, lowerText);
      }

      // Check for lend intent
      const isLendOperation = lendSynonyms.some(synonym => lowerText.includes(synonym));
      if (isLendOperation) {
        return parseLendIntent(text, lowerText);
      }

      return null;
    };

    const parseBorrowIntent = (text: string, lowerText: string): BorrowIntent | null => {
      // Check if it's a status query first
      const isStatusQuery = lowerText.includes('meus empréstimos') ||
                           lowerText.includes('status de empréstimos') ||
                           lowerText.includes('quanto tenho emprestado') ||
                           lowerText.includes('empréstimos ativos') ||
                           lowerText.includes('posições de empréstimo') ||
                           (lowerText.includes('empréstimo') && (lowerText.includes('status') || lowerText.includes('situação')));
      
      if (isStatusQuery) {
        return {
          action: 'borrow',
          borrowAsset: '',
          borrowAmount: 0,
          isOperation: false
        };
      }

      // Parse borrow operation with expanded patterns
      const borrowPatterns = [
        /(?:tomar emprestado|pegar emprestado|quero pegar|quero tomar|borrow|empréstimo)\s+(?:de\s+)?(\d+(?:\.\d+)?)?\s*([A-Z]{2,10})/i,
        /(\d+(?:\.\d+)?)\s+([A-Z]{2,10})\s+(?:emprestado|empréstimo)/i
      ];
      
      for (const pattern of borrowPatterns) {
        const tokenMatch = text.match(pattern);
        if (tokenMatch) {
          const [, amountStr, asset] = tokenMatch;
          const amount = amountStr ? parseFloat(amountStr) : 0;
          
          if (amount > 0) {
            const result: BorrowIntent = {
              action: 'borrow',
              borrowAsset: asset.toUpperCase(),
              borrowAmount: amount,
              isOperation: true
            };

            // Check for collateral
            const collateralMatch = text.match(/(?:com|colateral|colocando)\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10})/i);
            if (collateralMatch) {
              const [, collateralAmountStr, collateralAsset] = collateralMatch;
              const collateralAmount = parseFloat(collateralAmountStr);
              if (!isNaN(collateralAmount) && collateralAmount > 0) {
                result.collateralAsset = collateralAsset.toUpperCase();
                result.collateralAmount = collateralAmount;
              }
            }

            return result;
          }
        }
      }

      // Partial borrow intent (just mentions borrowing without specifics)
      return {
        action: 'borrow',
        borrowAsset: '',
        borrowAmount: 0,
        isOperation: true
      };
    };

    const parseSwapIntent = (text: string, lowerText: string): SwapIntent | null => {
      // Parse swap patterns
      const swapPatterns = [
        /(?:trocar|converter|swapar|swap)\s+(\d+(?:\.\d+)?)?\s*([A-Z]{2,10})?\s+(?:para|por|to)\s+([A-Z]{2,10})/i,
        /(\d+(?:\.\d+)?)\s+([A-Z]{2,10})\s+(?:para|por|to)\s+([A-Z]{2,10})/i
      ];

      for (const pattern of swapPatterns) {
        const match = text.match(pattern);
        if (match) {
          const [, amountStr, fromAsset, toAsset] = match;
          const amount = amountStr ? parseFloat(amountStr) : 0;
          
          return {
            action: 'swap',
            fromAsset: fromAsset?.toUpperCase(),
            fromAmount: amount > 0 ? amount : undefined,
            toAsset: toAsset?.toUpperCase(),
            isOperation: true
          };
        }
      }

      return {
        action: 'swap',
        isOperation: true
      };
    };

    const parseStakeIntent = (text: string, lowerText: string): StakeIntent | null => {
      // Parse stake patterns
      const stakePatterns = [
        /(?:fazer\s+)?(?:staking|stake|alocar)\s+(?:de\s+)?(\d+(?:\.\d+)?)\s+([A-Z]{2,10})(?:\s+(?:por|durante)\s+(\d+)\s+dias?)?/i,
        /(\d+(?:\.\d+)?)\s+([A-Z]{2,10})\s+(?:em\s+)?(?:staking|stake)/i
      ];

      for (const pattern of stakePatterns) {
        const match = text.match(pattern);
        if (match) {
          const [, amountStr, asset, periodStr] = match;
          const amount = amountStr ? parseFloat(amountStr) : 0;
          const period = periodStr ? parseInt(periodStr) : undefined;
          
          return {
            action: 'stake',
            asset: asset?.toUpperCase(),
            amount: amount > 0 ? amount : undefined,
            period,
            isOperation: true
          };
        }
      }

      return {
        action: 'stake',
        isOperation: true
      };
    };

    const parseLendIntent = (text: string, lowerText: string): LendIntent | null => {
      // Parse lend patterns
      const lendPatterns = [
        /(?:emprestar|fornecer\s+liquidez|lend)\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10})/i,
        /(\d+(?:\.\d+)?)\s+([A-Z]{2,10})\s+(?:emprestado|emprestar)/i
      ];

      for (const pattern of lendPatterns) {
        const match = text.match(pattern);
        if (match) {
          const [, amountStr, asset] = match;
          const amount = amountStr ? parseFloat(amountStr) : 0;
          
          return {
            action: 'lend',
            asset: asset?.toUpperCase(),
            amount: amount > 0 ? amount : undefined,
            isOperation: true
          };
        }
      }

      return {
        action: 'lend',
        isOperation: true
      };
    };

    const newIntent = parseIntent(inputValue);
    setIntent(newIntent);
  }, [inputValue]);

  return intent;
};