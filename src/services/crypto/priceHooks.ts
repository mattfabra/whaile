
import { useState, useEffect, useCallback, useRef } from 'react';
import { initialPrices } from './initialData';
import { CryptoPrice } from './types';
import { fetchCryptoData } from './coingeckoApi';

// Config for the update frequency
const UPDATE_INTERVAL = 300000; // 5 minutes between regular updates (increased from 1 min)
const SIGNIFICANT_CHANGE_THRESHOLD = 5; // 5% threshold for significant change (increased from 2%)

export const useCryptoPrices = () => {
  const [prices, setPrices] = useState<CryptoPrice[]>(initialPrices);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const updateInProgressRef = useRef(false);
  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Function to fetch and update prices with debounce
  const updatePrices = useCallback(async () => {
    // Skip if update already in progress
    if (updateInProgressRef.current) {
      return;
    }
    
    updateInProgressRef.current = true;
    setIsLoading(true);
    
    try {
      console.log("Fetching new crypto prices...");
      const newPrices = await fetchCryptoData();
      if (newPrices.length > 0) {
        setPrices(newPrices);
        setLastUpdate(new Date());
        console.log("Crypto prices updated successfully");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch cryptocurrency data');
      console.error('Error updating prices:', err);
    } finally {
      setIsLoading(false);
      updateInProgressRef.current = false;
    }
  }, []);

  // Check if there's a significant change between old and new prices
  const hasSignificantChange = useCallback((oldPrices: CryptoPrice[], newPrices: CryptoPrice[]): boolean => {
    for (const newPrice of newPrices) {
      const oldPrice = oldPrices.find(p => p.symbol === newPrice.symbol);
      if (!oldPrice) continue;
      
      const percentChange = Math.abs((newPrice.price - oldPrice.price) / oldPrice.price * 100);
      if (percentChange >= SIGNIFICANT_CHANGE_THRESHOLD) {
        console.log(`Significant price change detected for ${newPrice.symbol}: ${percentChange.toFixed(2)}%`);
        return true;
      }
    }
    return false;
  }, []);
  
  // Function to refresh prices with debounce
  const refreshPrices = useCallback(() => {
    // Clear any pending updates
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    
    // Set a small delay to avoid multiple calls
    updateTimeoutRef.current = setTimeout(() => {
      updatePrices();
      updateTimeoutRef.current = null;
    }, 300);
  }, [updatePrices]);
  
  // Initial data fetch only once when component mounts
  useEffect(() => {
    // Only fetch if we have no prices or prices are old
    if (prices.length === 0 || (prices.length > 0 && prices[0].lastUpdated)) {
      const lastUpdateTimestamp = prices[0]?.lastUpdated 
        ? new Date(prices[0].lastUpdated).getTime() 
        : 0;
      
      const now = new Date().getTime();
      const isDataStale = (now - lastUpdateTimestamp) > UPDATE_INTERVAL;
      
      if (isDataStale) {
        console.log("Initial price data is stale, refreshing...");
        refreshPrices();
      } else {
        console.log("Using existing price data");
        setIsLoading(false);
      }
    } else {
      console.log("No price data, fetching initial data...");
      refreshPrices();
    }
    
    // Cleanup function
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  
  // Less frequent background updates - only using the interval approach for significant changes  
  useEffect(() => {
    const interval = setInterval(async () => {
      // Skip if update already in progress or if it's been less than UPDATE_INTERVAL since last update
      if (updateInProgressRef.current) return;
      
      const timeSinceLastUpdate = Date.now() - lastUpdate.getTime();
      if (timeSinceLastUpdate < UPDATE_INTERVAL) {
        return;
      }
      
      console.log("Checking for significant price changes...");
      try {
        const newPrices = await fetchCryptoData();
        if (newPrices.length > 0) {
          // Only update UI if there's a significant price change
          const shouldUpdate = hasSignificantChange(prices, newPrices);
          
          if (shouldUpdate) {
            console.log('Significant price change detected, updating UI');
            setPrices(newPrices);
            setLastUpdate(new Date());
          } else {
            console.log('No significant price change, skipping update');
          }
        }
      } catch (err) {
        console.error('Background price update error:', err);
      }
    }, UPDATE_INTERVAL);

    return () => clearInterval(interval);
  }, [prices, hasSignificantChange, lastUpdate]);

  const getPriceBySymbol = useCallback((symbol: string): CryptoPrice | undefined => {
    return prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
  }, [prices]);

  return { 
    prices, 
    isLoading, 
    error, 
    getPriceBySymbol,
    lastUpdate,
    refreshPrices
  };
};

// Hook for a single crypto price
export const useCryptoPrice = (symbol: string) => {
  const { prices, isLoading, error, refreshPrices } = useCryptoPrices();
  const price = prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
  
  return { price, isLoading, error, refreshPrices };
};
