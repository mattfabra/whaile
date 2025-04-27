
import { useMemo } from 'react';
import { useCryptoPrices } from './useCryptoPrices';

export const useCryptoPrice = (symbol: string) => {
  const { prices, isLoading, error, refreshPrices } = useCryptoPrices();
  
  const price = useMemo(() => 
    prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase()),
    [prices, symbol]
  );
  
  return { price, isLoading, error, refreshPrices };
};
