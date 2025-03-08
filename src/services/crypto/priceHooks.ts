
import { useState, useEffect } from 'react';
import { initialPrices } from './initialData';
import { CryptoPrice } from './types';

// Simulate real-time price updates with more realistic market behavior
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
    
    // Real-time price simulation with market patterns
    const interval = setInterval(() => {
      setPrices(currentPrices => 
        currentPrices.map(crypto => {
          // More sophisticated price movement simulation
          // 1. Market sentiment factor (ranging from -0.5 to 0.5)
          const marketSentiment = Math.random() * 1 - 0.5;
          
          // 2. Volatility factor based on the crypto (some are more volatile)
          const volatilityFactors: {[key: string]: number} = {
            'BTC': 0.5,
            'ETH': 0.6,
            'SOL': 0.9,
            'AVAX': 0.8,
            'MATIC': 0.7,
            'AI': 1.0,
            'QUANTUM': 0.85,
            'META': 0.75,
            'GREEN': 0.65,
            'DEFI+': 0.95
          };
          const volatility = volatilityFactors[crypto.symbol] || 0.7;
          
          // 3. Random "news" impact (occasional larger movements)
          const newsImpact = Math.random() > 0.97 ? 
            (Math.random() * 0.08 - 0.04) * volatility : 0;
          
          // 4. Small random fluctuation
          const randomFluctuation = (Math.random() * 0.006 - 0.003) * volatility;
          
          // Combined movement factor
          const movementFactor = marketSentiment * volatility * 0.004 + 
                                randomFluctuation + 
                                newsImpact;
          
          // Calculate new price with a more natural feeling
          const newPrice = Math.max(0.01, crypto.price * (1 + movementFactor));
          
          // Calculate new 24h change (slowly drifting)
          const changeAdjustment = (Math.random() * 0.2 - 0.1) * volatility;
          const newChange = Math.min(15, Math.max(-15, crypto.change24h + changeAdjustment));
          
          // Calculate new volume (occasional spikes)
          const volumeChange = 1 + (Math.random() * 0.04 - 0.02) + (Math.random() > 0.98 ? 0.2 : 0);
          const newVolume = crypto.volume24h * volumeChange;
          
          return {
            ...crypto,
            price: parseFloat(newPrice.toFixed(newPrice < 1 ? 4 : 2)),
            change24h: parseFloat(newChange.toFixed(2)),
            volume24h: Math.round(newVolume),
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
