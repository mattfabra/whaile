import { Transaction } from "@/components/trading/TransactionHistory";
import { Asset } from "@/types/wallet";

// Keys for localStorage
const TRANSACTIONS_STORAGE_KEY = 'whale_transactions';
const ASSETS_STORAGE_KEY = 'whale_assets';
const BALANCE_STORAGE_KEY = 'whale_balance';

// Load transactions from localStorage
export const loadTransactions = (): Transaction[] => {
  try {
    const storedTransactions = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (storedTransactions) {
      const parsed = JSON.parse(storedTransactions);
      // Convert string dates back to Date objects
      return parsed.map((tx: any) => ({
        ...tx,
        timestamp: new Date(tx.timestamp)
      }));
    }
  } catch (error) {
    console.error("Error loading transactions:", error);
  }
  return [];
};

// Save transactions to localStorage
export const saveTransactions = (transactions: Transaction[]): void => {
  try {
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    console.error("Error saving transactions:", error);
  }
};

// Load assets from localStorage
export const loadAssets = (): Asset[] => {
  try {
    const storedAssets = localStorage.getItem(ASSETS_STORAGE_KEY);
    if (storedAssets) {
      return JSON.parse(storedAssets);
    }
  } catch (error) {
    console.error("Error loading assets:", error);
  }
  return [];
};

// Save assets to localStorage
export const saveAssets = (assets: Asset[]): void => {
  try {
    localStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(assets));
  } catch (error) {
    console.error("Error saving assets:", error);
  }
};

// Load balance from localStorage
export const loadBalance = (): number => {
  try {
    const storedBalance = localStorage.getItem(BALANCE_STORAGE_KEY);
    if (storedBalance) {
      return parseFloat(storedBalance);
    }
  } catch (error) {
    console.error("Error loading balance:", error);
  }
  return 0;
};

// Save balance to localStorage
export const saveBalance = (balance: number): void => {
  try {
    localStorage.setItem(BALANCE_STORAGE_KEY, balance.toString());
  } catch (error) {
    console.error("Error saving balance:", error);
  }
};

// Calculate portfolio value based on assets and current prices
export const calculatePortfolioValue = (
  assets: Asset[], 
  prices: { symbol: string; price: number; change24h?: number }[]
): {
  currentValue: number;
  previousValue: number;
  percentChange: number;
} => {
  let currentValue = 0;
  let previousValue = 0;

  if (assets.length === 0 || prices.length === 0) {
    return { currentValue: 0, previousValue: 0, percentChange: 0 };
  }

  assets.forEach(asset => {
    const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
    
    if (priceData) {
      // Use the actual amount of the asset and multiply by the current price
      currentValue += asset.amount * priceData.price;
      
      // Calculate previous value based on 24h change
      // Use change24h if available, otherwise assume no change
      const change24h = priceData.change24h || 0;
      const previousPrice = priceData.price / (1 + (change24h / 100));
      previousValue += asset.amount * previousPrice;
    } else {
      // Fallback to using stored value if no price data found
      currentValue += asset.value;
      previousValue += asset.value;
    }
  });

  // Calculate percentage change
  const percentChange = previousValue > 0 
    ? ((currentValue - previousValue) / previousValue) * 100 
    : 0;

  return {
    currentValue,
    previousValue,
    percentChange
  };
};

// Helper function to calculate asset distribution percentages
export const calculateAssetDistribution = (
  assets: Asset[],
  prices: { symbol: string; price: number }[]
): { symbol: string; percentage: number; value: number }[] => {
  if (assets.length === 0 || prices.length === 0) {
    return [];
  }

  // Calculate total portfolio value
  let totalValue = 0;
  assets.forEach(asset => {
    const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
    if (priceData) {
      // Use actual asset amount multiplied by current price
      totalValue += asset.amount * priceData.price;
    } else {
      totalValue += asset.value;
    }
  });

  // Calculate percentage for each asset
  return assets.map(asset => {
    const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
    // Use actual asset amount for value calculation
    const value = priceData ? asset.amount * priceData.price : asset.value;
    const percentage = (value / totalValue) * 100;

    return {
      symbol: asset.symbol,
      percentage,
      value
    };
  }).sort((a, b) => b.percentage - a.percentage); // Sort by percentage (descending)
};

// Save lending positions to localStorage
export const saveLendingPositions = (positions: any[]): void => {
  try {
    localStorage.setItem('whale_lending_positions', JSON.stringify(positions));
  } catch (error) {
    console.error("Error saving lending positions:", error);
  }
};

// Save borrowing positions to localStorage
export const saveBorrowingPositions = (positions: any[]): void => {
  try {
    localStorage.setItem('whale_borrowing_positions', JSON.stringify(positions));
  } catch (error) {
    console.error("Error saving borrowing positions:", error);
  }
};
