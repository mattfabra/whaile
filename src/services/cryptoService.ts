
import { useState, useEffect } from 'react';

export interface CryptoPrice {
  symbol: string;
  price: number;
  change24h: number;
  volume24h: number;
  marketCap: number;
  lastUpdated: string;
}

// Initial mocked data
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
  // Additional 2025 future coins
  { 
    symbol: 'AI', 
    price: 85.42, 
    change24h: 4.7, 
    volume24h: 5600000000, 
    marketCap: 94000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'QUANTUM', 
    price: 310.75, 
    change24h: 2.3, 
    volume24h: 8900000000, 
    marketCap: 152000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'META', 
    price: 125.80, 
    change24h: 1.9, 
    volume24h: 7200000000, 
    marketCap: 110000000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'GREEN', 
    price: 42.65, 
    change24h: 3.1, 
    volume24h: 2100000000, 
    marketCap: 38500000000,
    lastUpdated: new Date().toISOString()
  },
  { 
    symbol: 'DEFI+', 
    price: 214.30, 
    change24h: 5.4, 
    volume24h: 4800000000, 
    marketCap: 76000000000,
    lastUpdated: new Date().toISOString()
  }
];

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
    }, 2000); // Update every 2 seconds for more real-time feel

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

// Simulated market news and events for 2025
export const getMarketNews = () => {
  const news = [
    {
      title: "Reguladores globais anunciam novo framework para DeFi",
      source: "CryptoNews Global",
      date: "2025-05-15",
      sentiment: "positive"
    },
    {
      title: "Nova tecnologia quântica ameaça segurança de criptomoedas antigas",
      source: "Tech Blockchain Review",
      date: "2025-04-30",
      sentiment: "negative"
    },
    {
      title: "Grandes corporações adotam tokenização de ativos usando blockchain verde",
      source: "Business Blockchain Insider",
      date: "2025-06-03",
      sentiment: "positive"
    },
    {
      title: "IA e blockchain: Novo protocolo revoluciona mercado de predição",
      source: "AI Crypto Journal",
      date: "2025-05-22",
      sentiment: "positive"
    },
    {
      title: "Mercado de DeFi atinge novo recorde de TVL com $500 bilhões",
      source: "DeFi Pulse Journal",
      date: "2025-05-10",
      sentiment: "positive"
    },
    {
      title: "Ethereum 3.0 lançado com 100.000 transações por segundo",
      source: "ETH Daily News",
      date: "2025-03-15",
      sentiment: "positive"
    },
    {
      title: "Bitcoin se torna reserva oficial em três novos países",
      source: "Crypto Economics Report",
      date: "2025-04-12",
      sentiment: "positive"
    },
    {
      title: "Nova falha de segurança descoberta em protocolos de staking populares",
      source: "Security Blockchain Review",
      date: "2025-06-01",
      sentiment: "negative"
    }
  ];
  
  // Return 3 random news items
  return news.sort(() => 0.5 - Math.random()).slice(0, 3);
};

// Get personalized recommendations based on portfolio analysis
export const getPersonalizedRecommendations = (userPortfolio: string[]) => {
  const allRecommendations = {
    "conservative": ["BTC", "ETH", "USDT", "GREEN"],
    "balanced": ["BTC", "ETH", "SOL", "AVAX", "META"],
    "growth": ["ETH", "SOL", "AVAX", "AI", "DEFI+"],
    "aggressive": ["SOL", "AI", "QUANTUM", "DEFI+", "META"],
    "defi-focused": ["DEFI+", "ETH", "AVAX", "AI", "GREEN"],
    "tech-focused": ["AI", "QUANTUM", "META", "ETH", "SOL"]
  };
  
  // Simple logic to determine portfolio style based on holdings
  let portfolioStyle = "balanced";
  
  const hasBitcoin = userPortfolio.includes("BTC");
  const hasEthereum = userPortfolio.includes("ETH");
  const hasStablecoins = userPortfolio.includes("USDT") || userPortfolio.includes("USDC");
  const hasNewTech = userPortfolio.includes("AI") || userPortfolio.includes("QUANTUM");
  
  if (hasBitcoin && hasEthereum && hasStablecoins && !hasNewTech) {
    portfolioStyle = "conservative";
  } else if (hasNewTech && userPortfolio.length > 5) {
    portfolioStyle = "aggressive";
  } else if (userPortfolio.includes("DEFI+") || userPortfolio.includes("AVAX")) {
    portfolioStyle = "defi-focused";
  } else if (userPortfolio.includes("AI") && userPortfolio.includes("META")) {
    portfolioStyle = "tech-focused";
  }
  
  return {
    style: portfolioStyle,
    recommendations: allRecommendations[portfolioStyle as keyof typeof allRecommendations]
  };
};
