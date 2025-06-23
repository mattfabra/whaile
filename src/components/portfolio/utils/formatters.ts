
export const formatBrazilianCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).replace('R$', '$');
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
    import { formatCryptoBalanceSimple } from '@/utils/cryptoFormatters';
    return formatCryptoBalanceSimple(amount, 8);
  }
};
