
import { CryptoPrice } from './types';

const COINGECKO_API_URL = 'https://api.coingecko.com/api/v3';

// List of cryptocurrencies we want to track
const CRYPTO_IDS = [
  'bitcoin',
  'ethereum',
  'tether',
  'binancecoin',
  'ripple',
  'solana',
  'cardano',
  'dogecoin',
  'polkadot',
  'matic-network',
  'avalanche-2',
  'chainlink',
  'uniswap',
  'litecoin',
  'tron',
  'stellar',
  'monero',
  'cosmos',
  'aave',
];

// Mapping from CoinGecko IDs to our symbol format
const ID_TO_SYMBOL: Record<string, string> = {
  'bitcoin': 'BTC',
  'ethereum': 'ETH',
  'tether': 'USDT',
  'binancecoin': 'BNB',
  'ripple': 'XRP',
  'solana': 'SOL',
  'cardano': 'ADA',
  'dogecoin': 'DOGE',
  'polkadot': 'DOT',
  'matic-network': 'MATIC',
  'avalanche-2': 'AVAX',
  'chainlink': 'LINK',
  'uniswap': 'UNI',
  'litecoin': 'LTC',
  'tron': 'TRX',
  'stellar': 'XLM',
  'monero': 'XMR',
  'cosmos': 'ATOM',
  'aave': 'AAVE',
};

export const fetchCryptoData = async (): Promise<CryptoPrice[]> => {
  try {
    // Fetch prices with additional data
    const url = `${COINGECKO_API_URL}/coins/markets?vs_currency=usd&ids=${CRYPTO_IDS.join(',')}&order=market_cap_desc&per_page=100&page=1&sparkline=false&price_change_percentage=24h`;
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error('CoinGecko API error:', response.status);
      throw new Error(`CoinGecko API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    return data.map((coin: any) => ({
      symbol: ID_TO_SYMBOL[coin.id] || coin.symbol.toUpperCase(),
      name: coin.name,
      price: coin.current_price,
      change24h: coin.price_change_percentage_24h,
      volume24h: coin.total_volume,
      marketCap: coin.market_cap,
      lastUpdated: new Date().toISOString(),
      image: coin.image, // Add the image URL from the API response
    }));
  } catch (error) {
    console.error('Error fetching cryptocurrency data:', error);
    return [];
  }
};

export const SYMBOL_TO_ID: Record<string, string> = Object.entries(ID_TO_SYMBOL).reduce(
  (acc, [id, symbol]) => {
    acc[symbol] = id;
    return acc;
  },
  {} as Record<string, string>
);

// Get price history for a specific cryptocurrency
export const fetchPriceHistory = async (symbol: string, days: number): Promise<{prices: [number, number][]}> => {
  try {
    const id = SYMBOL_TO_ID[symbol];
    if (!id) {
      throw new Error(`Unknown symbol: ${symbol}`);
    }
    
    // Adjust interval based on days for better granularity
    let interval = '';
    if (days === 1) {
      interval = '&interval=hourly';
    } else if (days <= 7) {
      interval = '&interval=hourly';
    } else {
      interval = '&interval=daily';
    }
    
    const url = `${COINGECKO_API_URL}/coins/${id}/market_chart?vs_currency=usd&days=${days}${interval}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`CoinGecko API error: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error fetching price history for ${symbol}:`, error);
    return { prices: [] };
  }
};

// Enhanced version for chart data with better formatting
export const fetchPriceHistoryForChart = async (symbol: string, days: number) => {
  const result = await fetchPriceHistory(symbol, days);
  
  if (!result.prices || result.prices.length === 0) {
    return { chartData: [], error: 'No price data available' };
  }
  
  const chartData = result.prices.map(([timestamp, price]) => ({
    timestamp,
    price,
    date: new Date(timestamp).toISOString().split('T')[0],
    time: new Date(timestamp).toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }));
  
  return { chartData, error: null };
};
