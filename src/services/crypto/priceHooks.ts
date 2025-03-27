import { useState, useEffect, useCallback } from 'react';
import { initialPrices } from './initialData';
import { CryptoPrice } from './types';
import { fetchCryptoData } from './coingeckoApi';

// Config for the update frequency
const UPDATE_INTERVAL = 60000; // 1 minute between regular updates
const SIGNIFICANT_CHANGE_THRESHOLD = 2; // 2% threshold for significant change

export const useCryptoPrices = () => {
  const [prices, setPrices] = useState<CryptoPrice[]>(initialPrices);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  // Function to fetch and update prices
  const updatePrices = useCallback(async () => {
    try {
      const newPrices = await fetchCryptoData();
      if (newPrices.length > 0) {
        setPrices(newPrices);
        setLastUpdate(new Date());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch cryptocurrency data');
      console.error('Error updating prices:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Check if there's a significant change between old and new prices
  const hasSignificantChange = (oldPrices: CryptoPrice[], newPrices: CryptoPrice[]): boolean => {
    for (const newPrice of newPrices) {
      const oldPrice = oldPrices.find(p => p.symbol === newPrice.symbol);
      if (!oldPrice) continue;
      
      const percentChange = Math.abs((newPrice.price - oldPrice.price) / oldPrice.price * 100);
      if (percentChange >= SIGNIFICANT_CHANGE_THRESHOLD) {
        return true;
      }
    }
    return false;
  };
  
  // Initial data fetch
  useEffect(() => {
    setIsLoading(true);
    updatePrices();
  }, [updatePrices]);
  
  // Regular updates
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const newPrices = await fetchCryptoData();
        if (newPrices.length > 0) {
          // Check if there's a significant change before updating the UI
          const shouldUpdate = hasSignificantChange(prices, newPrices);
          
          if (shouldUpdate) {
            console.log('Significant price change detected, updating UI');
            setPrices(newPrices);
            setLastUpdate(new Date());
          } else {
            // Still update prices in the background without UI refresh
            setPrices(prev => {
              // Keep the same references if no significant changes
              if (JSON.stringify(prev) === JSON.stringify(newPrices)) {
                return prev;
              }
              return newPrices;
            });
          }
        }
      } catch (err) {
        console.error('Background price update error:', err);
      }
    }, UPDATE_INTERVAL);

    return () => clearInterval(interval);
  }, [prices, updatePrices]);

  const getPriceBySymbol = (symbol: string): CryptoPrice | undefined => {
    return prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
  };

  return { 
    prices, 
    isLoading, 
    error, 
    getPriceBySymbol,
    lastUpdate,
    refreshPrices: updatePrices
  };
};

// Hook for a single crypto price
export const useCryptoPrice = (symbol: string) => {
  const { prices, isLoading, error, refreshPrices } = useCryptoPrices();
  const price = prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
  
  return { price, isLoading, error, refreshPrices };
};
