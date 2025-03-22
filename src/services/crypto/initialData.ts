
import { CryptoPrice } from "./types";

// Initial mocked data
export const initialPrices: CryptoPrice[] = [
  { 
    symbol: 'BTC', 
    name: 'Bitcoin',
    price: 42000, 
    change24h: 3.2, 
    volume24h: 30000000000, 
    marketCap: 820000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'ETH', 
    name: 'Ethereum',
    price: 2800, 
    change24h: 2.5, 
    volume24h: 15000000000, 
    marketCap: 350000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'SOL', 
    name: 'Solana',
    price: 98, 
    change24h: 5.1, 
    volume24h: 3500000000, 
    marketCap: 42000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'AVAX', 
    name: 'Avalanche',
    price: 35, 
    change24h: 1.8, 
    volume24h: 1500000000, 
    marketCap: 12000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'MATIC', 
    name: 'Polygon',
    price: 0.85, 
    change24h: -1.2, 
    volume24h: 900000000, 
    marketCap: 8500000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'BNB', 
    name: 'Binance Coin',
    price: 310, 
    change24h: 0.5, 
    volume24h: 2000000000, 
    marketCap: 48000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'DOGE', 
    name: 'Dogecoin',
    price: 0.12, 
    change24h: 1.8, 
    volume24h: 800000000, 
    marketCap: 16000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'ADA', 
    name: 'Cardano',
    price: 0.45, 
    change24h: 0.2, 
    volume24h: 500000000, 
    marketCap: 15800000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'DOT', 
    name: 'Polkadot',
    price: 7.8, 
    change24h: -0.5, 
    volume24h: 300000000, 
    marketCap: 9000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'XRP', 
    name: 'Ripple',
    price: 0.50, 
    change24h: 1.2, 
    volume24h: 1200000000, 
    marketCap: 27000000000,
    lastUpdated: new Date().toISOString()
  },
  // Additional 2025 future coins
  { 
    symbol: 'AI', 
    name: 'Artificial Intelligence Token',
    price: 85.42, 
    change24h: 4.7, 
    volume24h: 5600000000, 
    marketCap: 94000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'QUANTUM', 
    name: 'Quantum Computing Chain',
    price: 310.75, 
    change24h: 2.3, 
    volume24h: 8900000000, 
    marketCap: 152000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'META', 
    name: 'Metaverse Token',
    price: 125.80, 
    change24h: 1.9, 
    volume24h: 7200000000, 
    marketCap: 110000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'GREEN', 
    name: 'Green Energy Chain',
    price: 42.65, 
    change24h: 3.1, 
    volume24h: 2100000000, 
    marketCap: 38500000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'DEFI+', 
    name: 'DeFi Index',
    price: 214.30, 
    change24h: 5.4, 
    volume24h: 4800000000, 
    marketCap: 76000000000,
    lastUpdated: new Date().toISOString()
  }
];
