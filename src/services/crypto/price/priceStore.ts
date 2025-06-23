
import { CryptoPrice } from '../types';
import { initialPrices } from '../initialData';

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
