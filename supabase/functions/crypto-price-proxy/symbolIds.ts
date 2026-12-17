/** CoinGecko market-history IDs, independent of Solana swap liquidity. */
const SYMBOL_TO_ID: Record<string, string> = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  USDT: 'tether',
  BNB: 'binancecoin',
  XRP: 'ripple',
  WXRP: 'ripple',
  SOL: 'solana',
  ADA: 'cardano',
  DOGE: 'dogecoin',
  TRX: 'tron',
  LINK: 'chainlink',
  AVAX: 'avalanche-2',
  XLM: 'stellar',
  AAVE: 'aave',
  ONDO: 'ondo-finance',
  UNI: 'uniswap',
  WUNI: 'uniswap',
  SUI: 'sui',
  ENA: 'ethena',
  RENDER: 'render-token',
  RNDR: 'render-token',
  WBTC: 'wrapped-bitcoin',
  CBBTC: 'coinbase-wrapped-btc',
  DOT: 'polkadot',
  MATIC: 'matic-network',
  LTC: 'litecoin',
  XMR: 'monero',
  HYPE: 'hyperliquid',
  ZEC: 'zcash',
  NEAR: 'near',
  WNEAR: 'near',
  ATOM: 'cosmos',
};

export function getMarketHistoryId(symbol: string): string | undefined {
  return SYMBOL_TO_ID[symbol.trim().toUpperCase()];
}