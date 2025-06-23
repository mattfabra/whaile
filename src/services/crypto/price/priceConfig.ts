
// Configuration constants for price updates
export const PRICE_CONFIG = {
  UPDATE_INTERVAL: 300000, // 5 minutes between regular updates
  SIGNIFICANT_CHANGE_THRESHOLD: 1, // 1% for more responsive updates
  DEBOUNCE_DELAY: 300, // 300ms debounce delay for refreshing prices
} as const;
