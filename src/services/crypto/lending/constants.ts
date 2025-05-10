
// APY/APR data for various tokens (in percentage)
export const TOKEN_LENDING_RATES = {
  BTC: { apy: 3.5, apr: 5.2 },
  ETH: { apy: 4.2, apr: 6.1 },
  USDT: { apy: 8.5, apr: 10.2 },
  SOL: { apy: 5.8, apr: 7.5 },
  BNB: { apy: 4.5, apr: 6.8 },
  XRP: { apy: 3.8, apr: 5.9 },
  ADA: { apy: 4.0, apr: 6.3 },
  DOGE: { apy: 2.5, apr: 4.8 },
  DOT: { apy: 7.2, apr: 9.5 },
  MATIC: { apy: 6.5, apr: 8.7 },
};

// Default APY/APR for tokens not in the list
export const DEFAULT_RATE = { apy: 4.0, apr: 6.0 };

// Token liquidity information (simulated pool sizes in USD)
export const TOKEN_LIQUIDITY = {
  BTC: 5000000,
  ETH: 7000000,
  USDT: 10000000,
  SOL: 2000000,
  BNB: 3000000,
  XRP: 1500000,
  ADA: 1200000,
  DOGE: 800000,
  DOT: 1000000,
  MATIC: 900000,
};

// Local storage keys
export const LENDING_POSITIONS_KEY = "whAiLe_lending_positions";
export const BORROWING_POSITIONS_KEY = "whAiLe_borrowing_positions";
