
import { useState, useEffect, useCallback, useRef } from 'react';
import { CryptoPrice } from '../types';
import { fetchCryptoData } from '../coingeckoApi';
import { priceStore, UPDATE_INTERVAL, SIGNIFICANT_CHANGE_THRESHOLD } from '../stores/priceStore';
import { hasSignificantChange } from '../utils/priceMonitoring';

export const useCryptoPrices = () => {
  const [prices, setPrices] = useState<CryptoPrice[]>(priceStore.prices);
  const [isLoading, setIsLoading] = useState<boolean>(priceStore.isLoading);
  const [error, setError] = useState<string | null>(priceStore.error);
  const [lastUpdate, setLastUpdate] = useState<Date>(priceStore.lastUpdate);
  
  const updateInProgressRef = useRef(false);
  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const refreshDebounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Function to fetch and update prices
  const updatePrices = useCallback(async () => {
    if (updateInProgressRef.current) return;
    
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
  
  // Function to refresh prices with debounce
  const refreshPrices = useCallback(() => {
    if (refreshDebounceTimerRef.current) {
      clearTimeout(refreshDebounceTimerRef.current);
    }
    
    priceStore.setLoading(true);
    
    refreshDebounceTimerRef.current = setTimeout(() => {
      if (!updateInProgressRef.current) {
        if (updateTimeoutRef.current) {
          clearTimeout(updateTimeoutRef.current);
          updateTimeoutRef.current = null;
        }
        
        updatePrices();
      }
      refreshDebounceTimerRef.current = null;
    }, 300);
  }, [updatePrices]);
  
  // Sync with store updates
  useEffect(() => {
    const handleStoreUpdate = () => {
      setPrices(priceStore.prices);
      setIsLoading(priceStore.isLoading);
      setError(priceStore.error);
      setLastUpdate(priceStore.lastUpdate);
    };
    
    priceStore.listeners.add(handleStoreUpdate);
    
    // Initial data fetch if needed
    if (priceStore.prices.length === 0 || 
        (priceStore.prices.length > 0 && priceStore.prices[0].lastUpdated)) {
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
    
    // Setup background price monitoring
    const interval = setInterval(async () => {
      if (updateInProgressRef.current) return;
      
      const timeSinceLastUpdate = Date.now() - priceStore.lastUpdate.getTime();
      if (timeSinceLastUpdate < UPDATE_INTERVAL) return;
      
      console.log("Checking for significant price changes...");
      try {
        const newPrices = await fetchCryptoData();
        if (newPrices.length > 0) {
          const shouldUpdate = hasSignificantChange(priceStore.prices, newPrices, SIGNIFICANT_CHANGE_THRESHOLD);
          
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

    return () => {
      if (refreshDebounceTimerRef.current) {
        clearTimeout(refreshDebounceTimerRef.current);
      }
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
      clearInterval(interval);
      priceStore.listeners.delete(handleStoreUpdate);
    };
  }, [refreshPrices]);

  return { 
    prices, 
    isLoading, 
    error, 
    lastUpdate,
    refreshPrices
  };
};

export * from './useSingleCryptoPrice';
