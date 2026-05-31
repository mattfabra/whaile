
import { formatCryptoBalanceSimple } from '@/utils/cryptoFormatters';

// USD formatter (proper en-US). For BRL-primary display, use <MoneyDisplay />.
export const formatBrazilianCurrency = (value: number): string => {
  return `$${(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const formatCryptoAmount = (amount: number, symbol: string): string => {
  if (amount === 0) return "0";
  
  const isFiat = ['USD', 'EUR', 'GBP', 'JPY', 'USDT', 'USDC', 'DAI'].includes(symbol.toUpperCase());
  
  if (isFiat) {
    return amount.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  } else {
    // Use the new smart formatting for crypto amounts
    return formatCryptoBalanceSimple(amount, 8);
  }
};
