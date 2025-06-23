
import { useCallback, useRef } from 'react';
import { CryptoPrice } from '../types';
import { fetchCryptoData } from '../coingeckoApi';
import { priceStore } from './priceStore';
import { PRICE_CONFIG } from './priceConfig';

export const usePriceUpdateService = () => {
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
      if (percentChange >= PRICE_CONFIG.SIGNIFICANT_CHANGE_THRESHOLD) {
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
    }, PRICE_CONFIG.DEBOUNCE_DELAY);
  }, [updatePrices]);

  // Cleanup function for refs
  const cleanup = useCallback(() => {
    if (refreshDebounceTimerRef.current) {
      clearTimeout(refreshDebounceTimerRef.current);
    }
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
  }, []);

  return {
    updatePrices,
    hasSignificantChange,
    refreshPrices,
    cleanup,
    updateInProgressRef,
    updateTimeoutRef
  };
};
