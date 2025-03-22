
export interface CryptoPrice {
  symbol: string;
  name: string;  // Added this property
  price: number;
  change24h: number;
  volume24h: number;
  marketCap: number;
  lastUpdated: string;
}

export interface MarketNews {
  title: string;
  source: string;
  date: string;
  sentiment: string;
}

export interface RecommendationStyle {
  style: string;
  recommendations: string[];
}
