
import { CryptoPrice } from '../types';
import { initialPrices } from '../initialData';

// Config for the update frequency
export const UPDATE_INTERVAL = 300000; // 5 minutes between regular updates
export const SIGNIFICANT_CHANGE_THRESHOLD = 5; // 5% threshold for significant change
export const DEBOUNCE_DELAY = 300; // 300ms debounce delay for refreshing prices

// Create a singleton store for prices to ensure single source of truth
export const priceStore = {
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
