import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { initialPrices } from './initialData';
import { CryptoPrice } from './types';
import { fetchCryptoData } from './coingeckoApi';

// Config for the update frequency
const UPDATE_INTERVAL = 300000; // 5 minutes between regular updates
const SIGNIFICANT_CHANGE_THRESHOLD = 1; // Reduced from 5% to 1% for more responsive updates
const DEBOUNCE_DELAY = 300; // 300ms debounce delay for refreshing prices

// Create a singleton store for prices to ensure single source of truth
const priceStore = {
  prices: initialPrices,
  isLoading: true,
  error: null as string | null,
  lastUpdate: new Date(),
  listeners: new Set<() => void>(),
  
  // Method to notify all listeners of updates
  notifyListeners() {
    this.listeners.forEach(listener => listener());
  },
  
  // Update prices and notify listeners
  updatePrices(newPrices: CryptoPrice[]) {
    this.prices = newPrices;
    this.lastUpdate = new Date();
    this.notifyListeners();
  },
  
  // Set loading state and notify listeners
  setLoading(loading: boolean) {
    this.isLoading = loading;
    this.notifyListeners();
  },
  
  // Set error and notify listeners
  setError(error: string | null) {
    this.error = error;
    this.notifyListeners();
  }
};

export const useCryptoPrices = () => {
  // Use local state that will sync with the global store
  const [prices, setPrices] = useState<CryptoPrice[]>(priceStore.prices);
  const [isLoading, setIsLoading] = useState<boolean>(priceStore.isLoading);
  const [error, setError] = useState<string | null>(priceStore.error);
  const [lastUpdate, setLastUpdate] = useState<Date>(priceStore.lastUpdate);
  
  const updateInProgressRef = useRef(false);
  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const refreshDebounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Function to fetch and update prices
  const updatePrices = useCallback(async () => {
    // Skip if update already in progress
    if (updateInProgressRef.current) {
      return;
    }
    
    updateInProgressRef.current = true;
    priceStore.setLoading(true);
    
    try {
      console.log("Fetching new crypto prices...");
      const newPrices = await fetchCryptoData();
      if (newPrices.length > 0) {
        priceStore.updatePrices(newPrices);
        console.log("Crypto prices updated successfully");
      }
      priceStore.setError(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch cryptocurrency data';
      priceStore.setError(errorMessage);
      console.error('Error updating prices:', err);
    } finally {
      priceStore.setLoading(false);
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
    // Clear any pending debounced updates
    if (refreshDebounceTimerRef.current) {
      clearTimeout(refreshDebounceTimerRef.current);
    }
    
    // Set loading state immediately for better UX
    priceStore.setLoading(true);
    
    // Set a small delay to avoid multiple calls
    refreshDebounceTimerRef.current = setTimeout(() => {
      // Only trigger API call if no update is in progress
      if (!updateInProgressRef.current) {
        // Clear any pending scheduled updates
        if (updateTimeoutRef.current) {
          clearTimeout(updateTimeoutRef.current);
          updateTimeoutRef.current = null;
        }
        
        updatePrices();
      }
      refreshDebounceTimerRef.current = null;
    }, DEBOUNCE_DELAY);
  }, [updatePrices]);
  
  // Sync local state with global store when it changes
  useEffect(() => {
    const handleStoreUpdate = () => {
      setPrices(priceStore.prices);
      setIsLoading(priceStore.isLoading);
      setError(priceStore.error);
      setLastUpdate(priceStore.lastUpdate);
    };
    
    // Add listener to the store
    priceStore.listeners.add(handleStoreUpdate);
    
    // Initial data fetch only once when component mounts
    if (priceStore.prices.length === 0 || (priceStore.prices.length > 0 && priceStore.prices[0].lastUpdated)) {
      const lastUpdateTimestamp = priceStore.prices[0]?.lastUpdated 
        ? new Date(priceStore.prices[0].lastUpdated).getTime() 
        : 0;
      
      const now = new Date().getTime();
      const isDataStale = (now - lastUpdateTimestamp) > UPDATE_INTERVAL;
      
      if (isDataStale) {
        console.log("Initial price data is stale, refreshing...");
        refreshPrices();
      } else {
        console.log("Using existing price data");
        priceStore.setLoading(false);
      }
    } else {
      console.log("No price data, fetching initial data...");
      refreshPrices();
    }
    
    // Cleanup function
    return () => {
      if (refreshDebounceTimerRef.current) {
        clearTimeout(refreshDebounceTimerRef.current);
      }
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
      priceStore.listeners.delete(handleStoreUpdate);
    };
  }, [refreshPrices]); // eslint-disable-line react-hooks/exhaustive-deps
  
  // Less frequent background updates - only using the interval approach for significant changes  
  useEffect(() => {
    const interval = setInterval(async () => {
      // Skip if update already in progress or if it's been less than UPDATE_INTERVAL since last update
      if (updateInProgressRef.current) return;
      
      const timeSinceLastUpdate = Date.now() - priceStore.lastUpdate.getTime();
      if (timeSinceLastUpdate < UPDATE_INTERVAL) {
        return;
      }
      
      console.log("Checking for significant price changes...");
      try {
        const newPrices = await fetchCryptoData();
        if (newPrices.length > 0) {
          // Only update UI if there's a significant price change
          const shouldUpdate = hasSignificantChange(priceStore.prices, newPrices);
          
          if (shouldUpdate) {
            console.log('Significant price change detected, updating UI');
            priceStore.updatePrices(newPrices);
          } else {
            console.log('No significant price change, skipping update');
          }
        }
      } catch (err) {
        console.error('Background price update error:', err);
      }
    }, UPDATE_INTERVAL);

    return () => clearInterval(interval);
  }, [hasSignificantChange]);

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
  
  const price = useMemo(() => 
    prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase()),
    [prices, symbol]
  );
  
  return { price, isLoading, error, refreshPrices };
};
