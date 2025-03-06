
import { useState, useEffect } from 'react';

export interface CryptoPrice {
  symbol: string;
  price: number;
  change24h: number;
  volume24h: number;
  marketCap: number;
  lastUpdated: string;
}

// Mocked data (in a real app, this would come from an API)
const initialPrices: CryptoPrice[] = [
  { 
    symbol: 'BTC', 
    price: 42000, 
    change24h: 3.2, 
    volume24h: 30000000000, 
    marketCap: 820000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'ETH', 
    price: 2800, 
    change24h: 2.5, 
    volume24h: 15000000000, 
    marketCap: 350000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'SOL', 
    price: 98, 
    change24h: 5.1, 
    volume24h: 3500000000, 
    marketCap: 42000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'AVAX', 
    price: 35, 
    change24h: 1.8, 
    volume24h: 1500000000, 
    marketCap: 12000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'MATIC', 
    price: 0.85, 
    change24h: -1.2, 
    volume24h: 900000000, 
    marketCap: 8500000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'BNB', 
    price: 310, 
    change24h: 0.5, 
    volume24h: 2000000000, 
    marketCap: 48000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'DOGE', 
    price: 0.12, 
    change24h: 1.8, 
    volume24h: 800000000, 
    marketCap: 16000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'ADA', 
    price: 0.45, 
    change24h: 0.2, 
    volume24h: 500000000, 
    marketCap: 15800000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'DOT', 
    price: 7.8, 
    change24h: -0.5, 
    volume24h: 300000000, 
    marketCap: 9000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'XRP', 
    price: 0.50, 
    change24h: 1.2, 
    volume24h: 1200000000, 
    marketCap: 27000000000,
    lastUpdated: new Date().toISOString()
  },
];

// Simulate real-time price updates
export const useCryptoPrices = () => {
  const [prices, setPrices] = useState<CryptoPrice[]>(initialPrices);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    
    // Simulate API loading
    setTimeout(() => {
      setPrices(initialPrices);
      setIsLoading(false);
    }, 500);
    
    // Simulate real-time updates more frequently (every 3 seconds)
    const interval = setInterval(() => {
      setPrices(currentPrices => 
        currentPrices.map(crypto => {
          // More realistic price movements with occasional larger jumps
          const randomMultiplier = Math.random() > 0.95 ? 
            (Math.random() * 0.05 - 0.025) : // Occasional bigger movement (±2.5%)
            (Math.random() * 0.01 - 0.005);  // Normal small movement (±0.5%)
          
          const newPrice = parseFloat((crypto.price * (1 + randomMultiplier)).toFixed(2));
          const newChange = parseFloat((crypto.change24h + (Math.random() * 0.2 - 0.1)).toFixed(2));
          
          return {
            ...crypto,
            price: newPrice,
            change24h: newChange,
            lastUpdated: new Date().toISOString()
          };
        })
      );
    }, 3000); // Update every 3 seconds for more real-time feel

    return () => clearInterval(interval);
  }, []);

  const getPriceBySymbol = (symbol: string): CryptoPrice | undefined => {
    return prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
  };

  return { prices, isLoading, error, getPriceBySymbol };
};

// Hook for a single crypto price
export const useCryptoPrice = (symbol: string) => {
  const { prices, isLoading, error } = useCryptoPrices();
  const price = prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
  
  return { price, isLoading, error };
};
