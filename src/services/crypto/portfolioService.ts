
import { Asset, StakingPosition, LendingPosition, BorrowingPosition } from "@/types/wallet";
import { Transaction } from "@/components/trading/TransactionHistory";

// Load transactions from localStorage
export const loadTransactions = (): Transaction[] => {
  try {
    const storedTransactions = localStorage.getItem('transactions');
    return storedTransactions ? JSON.parse(storedTransactions) : [];
  } catch (error) {
    console.error("Error loading transactions:", error);
    return [];
  }
};

// Save transactions to localStorage
export const saveTransactions = (transactions: Transaction[]) => {
  try {
    localStorage.setItem('transactions', JSON.stringify(transactions));
  } catch (error) {
    console.error("Error saving transactions:", error);
  }
};

// Load assets from localStorage
export const loadAssets = (): Asset[] => {
  try {
    const storedAssets = localStorage.getItem('assets');
    return storedAssets ? JSON.parse(storedAssets) : [];
  } catch (error) {
    console.error("Error loading assets:", error);
    return [];
  }
};

// Save assets to localStorage
export const saveAssets = (assets: Asset[]) => {
  try {
    localStorage.setItem('assets', JSON.stringify(assets));
  } catch (error) {
    console.error("Error saving assets:", error);
  }
};

// Load balance from localStorage
export const loadBalance = (): number => {
  try {
    const storedBalance = localStorage.getItem('balance');
    return storedBalance ? parseFloat(storedBalance) : 0;
  } catch (error) {
    console.error("Error loading balance:", error);
    return 0;
  }
};

// Save balance to localStorage
export const saveBalance = (balance: number) => {
  try {
    localStorage.setItem('balance', balance.toString());
  } catch (error) {
    console.error("Error saving balance:", error);
  }
};

// Save staking positions to localStorage
export const saveStakingPositions = (positions: StakingPosition[]) => {
  try {
    localStorage.setItem('stakingPositions', JSON.stringify(positions));
  } catch (error) {
    console.error("Error saving staking positions:", error);
  }
};

// Load staking positions from localStorage
export const loadStakingPositions = (): StakingPosition[] => {
  try {
    const storedPositions = localStorage.getItem('stakingPositions');
    return storedPositions ? JSON.parse(storedPositions) : [];
  } catch (error) {
    console.error("Error loading staking positions:", error);
    return [];
  }
};

// Save lending positions to localStorage
export const saveLendingPositions = (positions: LendingPosition[]) => {
  try {
    localStorage.setItem('lendingPositions', JSON.stringify(positions));
  } catch (error) {
    console.error("Error saving lending positions:", error);
  }
};

// Load lending positions from localStorage
export const loadLendingPositions = (): LendingPosition[] => {
  try {
    const storedPositions = localStorage.getItem('lendingPositions');
    return storedPositions ? JSON.parse(storedPositions) : [];
  } catch (error) {
    console.error("Error loading lending positions:", error);
    return [];
  }
};

// Save borrowing positions to localStorage
export const saveBorrowingPositions = (positions: BorrowingPosition[]) => {
  try {
    localStorage.setItem('borrowingPositions', JSON.stringify(positions));
  } catch (error) {
    console.error("Error saving borrowing positions:", error);
  }
};

// Load borrowing positions from localStorage
export const loadBorrowingPositions = (): BorrowingPosition[] => {
  try {
    const storedPositions = localStorage.getItem('borrowingPositions');
    return storedPositions ? JSON.parse(storedPositions) : [];
  } catch (error) {
    console.error("Error loading borrowing positions:", error);
    return [];
  }
};

// Calculate the total value of a portfolio
export const calculatePortfolioValue = (
  assets: Asset[], 
  prices: any[]
): { currentValue: number; previousValue: number } => {
  const DUST_THRESHOLD = 0.00001;
  const nonZeroAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
  
  let currentValue = 0;
  let previousValue = 0;
  
  nonZeroAssets.forEach(asset => {
    // Handle USDT separately with 1:1 value
    if (asset.symbol.toUpperCase() === "USDT") {
      currentValue += asset.amount;
      previousValue += asset.amount;
      return;
    }
    
    const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
    if (priceData) {
      const currentPrice = priceData.price;
      // Calculate asset value based on current amount and price
      const assetValue = asset.amount * currentPrice;
      currentValue += assetValue;
      
      // Calculate previous value based on 24h change
      const change24h = priceData.change24h || 0;
      const previousPrice = currentPrice / (1 + (change24h / 100));
      previousValue += asset.amount * previousPrice;
    } else {
      // If no price data, use the asset's stored value
      currentValue += asset.value;
      previousValue += asset.value;
    }
  });
  
  return { currentValue, previousValue };
};

// Calculate the distribution of assets in a portfolio
export const calculateAssetDistribution = (
  assets: Asset[], 
  prices: any[]
): Array<{ name: string; value: number; color: string; actualValue: number }> => {
  const DUST_THRESHOLD = 0.00001;
  const nonZeroAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
  
  if (nonZeroAssets.length === 0 || prices.length === 0) {
    return [];
  }

  const { currentValue } = calculatePortfolioValue(nonZeroAssets, prices);
  if (currentValue === 0) {
    return [];
  }

  // Define colors for different cryptocurrencies
  const CRYPTO_COLORS: Record<string, string> = {
    BTC: "#F7931A",
    ETH: "#627EEA",
    SOL: "#00FFA3",
    XRP: "#23292F",
    ADA: "#0033AD",
    DOT: "#E6007A",
    AVAX: "#E84142",
    MATIC: "#8247E5",
    LINK: "#2A5ADA",
    USDT: "#26A17B",
    // Default color
    DEFAULT: "#38BDF8"
  };

  // Calculate percentage for each asset
  const distribution = nonZeroAssets.map(asset => {
    const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
    const value = priceData ? asset.amount * priceData.price : asset.value;
    const percentage = (value / currentValue) * 100;

    return {
      name: asset.symbol,
      value: percentage,
      // Use predefined color or default
      color: CRYPTO_COLORS[asset.symbol.toUpperCase()] || CRYPTO_COLORS.DEFAULT,
      actualValue: value,
    };
  });

  // Sort by value (descending)
  return distribution.sort((a, b) => b.value - a.value);
};
