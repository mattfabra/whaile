
import { CryptoPrice } from '../types';

// Persist last known prices in localStorage so a cold start (new tab / hard
// reload) doesn't have to wait for the CoinGecko fetch before the UI can
// price wallet balances. UI-only cache — operation flows still recompute
// from fresh data.
const CACHE_KEY = 'whaile:priceStore:v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h — prices refresh in background anyway

const readCache = (): { prices: CryptoPrice[]; lastUpdate: Date } => {
  try {
    if (typeof window === 'undefined') return { prices: [], lastUpdate: new Date(0) };
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return { prices: [], lastUpdate: new Date(0) };
    const parsed = JSON.parse(raw) as { prices: CryptoPrice[]; savedAt: number };
    if (!parsed?.prices?.length) return { prices: [], lastUpdate: new Date(0) };
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return { prices: [], lastUpdate: new Date(0) };
    return { prices: parsed.prices, lastUpdate: new Date(parsed.savedAt) };
  } catch {
    return { prices: [], lastUpdate: new Date(0) };
  }
};

const writeCache = (prices: CryptoPrice[]) => {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ prices, savedAt: Date.now() }),
    );
  } catch {
    /* ignore quota */
  }
};

const seeded = readCache();

// Create a singleton store for prices to ensure single source of truth
export const priceStore = {
  // Seed from localStorage cache so cold boot has prices instantly.
  prices: seeded.prices,
  isLoading: seeded.prices.length === 0,
  error: null as string | null,
  lastUpdate: seeded.lastUpdate,
  listeners: new Set<() => void>(),

  // Method to notify all listeners of updates
  notifyListeners() {
    this.listeners.forEach(listener => listener());
  },

  // Update prices and notify listeners
  updatePrices(newPrices: CryptoPrice[]) {
    // Mescla com a última cotação real conhecida: se uma fonte falhar para
    // um token, ele mantém o último preço real em vez de sumir da carteira.
    const fresh = new Set(newPrices.map(p => p.symbol.toUpperCase()));
    const kept = (this.prices || []).filter(p => !fresh.has(p.symbol.toUpperCase()));
    newPrices = [...newPrices, ...kept];
    this.prices = newPrices;
    this.lastUpdate = new Date();
    writeCache(newPrices);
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
