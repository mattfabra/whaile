import { CryptoPrice } from './types';

const CRYPTOCOMPARE_API_URL = 'https://min-api.cryptocompare.com/data/v2';

export interface NewsArticle {
  id: string;
  title: string;
  body: string;
  url: string;
  imageurl: string;
  source: string;
  published_on: number;
  categories: string[];
  source_info?: {
    name: string;
    lang: string;
  };
}

export interface ProcessedNewsArticle {
  id: string;
  title: string;
  summary: string;
  imageUrl: string;
  source: string;
  date: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  url: string;
}

// Cache for news data
interface CacheItem {
  data: ProcessedNewsArticle[];
  timestamp: number;
}

const newsCache = new Map<string, CacheItem>();
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

// Map crypto symbols to CryptoCompare symbols
const SYMBOL_MAPPING: Record<string, string> = {
  'BTC': 'BTC',
  'ETH': 'ETH',
  'USDT': 'USDT',
  'BNB': 'BNB',
  'XRP': 'XRP',
  'SOL': 'SOL',
  'ADA': 'ADA',
  'DOGE': 'DOGE',
  'DOT': 'DOT',
  'MATIC': 'MATIC',
  'AVAX': 'AVAX',
  'LINK': 'LINK',
  'UNI': 'UNI',
  'LTC': 'LTC',
  'TRX': 'TRX',
  'XLM': 'XLM',
  'XMR': 'XMR',
  'ATOM': 'ATOM',
  'AAVE': 'AAVE',
};

// Simple sentiment analysis based on keywords
const analyzeSentiment = (title: string, body: string): 'positive' | 'negative' | 'neutral' => {
  const text = `${title} ${body}`.toLowerCase();
  
  const positiveKeywords = [
    'alta', 'subida', 'crescimento', 'valorização', 'bullish', 'otimista', 'positivo',
    'ganhos', 'lucro', 'sucesso', 'parceria', 'acordo', 'adoção', 'inovação',
    'upgrade', 'melhoria', 'expansão', 'integração', 'buy', 'comprar', 'up', 'rise',
    'surge', 'rally', 'breakthrough', 'adoption', 'partnership', 'milestone'
  ];
  
  const negativeKeywords = [
    'queda', 'baixa', 'declínio', 'bearish', 'pessimista', 'negativo', 'perda',
    'crash', 'colapso', 'hack', 'problema', 'risco', 'preocupação', 'sell',
    'vender', 'down', 'drop', 'fall', 'decline', 'concern', 'warning', 'risk',
    'volatility', 'uncertainty', 'regulation'
  ];
  
  let positiveCount = 0;
  let negativeCount = 0;
  
  positiveKeywords.forEach(keyword => {
    if (text.includes(keyword)) positiveCount++;
  });
  
  negativeKeywords.forEach(keyword => {
    if (text.includes(keyword)) negativeCount++;
  });
  
  if (positiveCount > negativeCount) return 'positive';
  if (negativeCount > positiveCount) return 'negative';
  return 'neutral';
};

const processNewsArticle = (article: NewsArticle): ProcessedNewsArticle => {
  const sentiment = analyzeSentiment(article.title, article.body);
  
  return {
    id: article.id || String(article.published_on),
    title: article.title,
    summary: article.body.substring(0, 200) + '...',
    imageUrl: article.imageurl || 'https://images.unsplash.com/photo-1642790106117-e829e14a795f?w=300&h=160&fit=crop',
    source: article.source_info?.name || article.source || 'CryptoNews',
    date: new Date(article.published_on * 1000).toISOString().split('T')[0],
    sentiment,
    url: article.url,
  };
};

export const fetchCryptoNews = async (symbol: string): Promise<ProcessedNewsArticle[]> => {
  try {
    const cacheKey = symbol;
    const cached = newsCache.get(cacheKey);
    
    // Return cached data if still valid
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    // Map symbol to CryptoCompare format
    const mappedSymbol = SYMBOL_MAPPING[symbol.toUpperCase()];
    
    // Fetch general crypto news (CryptoCompare doesn't have symbol-specific filtering in free tier)
    const url = `${CRYPTOCOMPARE_API_URL}/news/?lang=EN&excludeCategories=Sponsored`;
    const response = await fetch(url);
    
    if (!response.ok) {
      console.warn('CryptoCompare API error, using fallback data');
      return getFallbackNews(symbol);
    }
    
    const data = await response.json();
    
    if (!data.Data || !Array.isArray(data.Data)) {
      console.warn('Invalid news data structure, using fallback');
      return getFallbackNews(symbol);
    }
    
    // Process and filter news
    let processedNews = data.Data
      .map(processNewsArticle)
      .filter((article: ProcessedNewsArticle) => {
        // Filter for relevance to the specific crypto
        const isRelevant = 
          article.title.toLowerCase().includes(symbol.toLowerCase()) ||
          article.title.toLowerCase().includes(mappedSymbol?.toLowerCase() || '') ||
          article.summary.toLowerCase().includes(symbol.toLowerCase()) ||
          article.summary.toLowerCase().includes(mappedSymbol?.toLowerCase() || '');
        
        return isRelevant;
      })
      .slice(0, 6); // Limit to 6 most recent relevant articles
    
    // If no relevant news found, return general crypto news
    if (processedNews.length === 0) {
      processedNews = data.Data
        .map(processNewsArticle)
        .slice(0, 4);
    }
    
    // Cache the results
    newsCache.set(cacheKey, {
      data: processedNews,
      timestamp: Date.now()
    });
    
    return processedNews;
  } catch (error) {
    console.error('Error fetching crypto news:', error);
    return getFallbackNews(symbol);
  }
};

// Fallback news data for when API fails
const getFallbackNews = (symbol: string): ProcessedNewsArticle[] => {
  return [
    {
      id: 'fallback-1',
      title: `${symbol} apresenta movimentação interessante no mercado`,
      summary: 'Análise técnica mostra padrões interessantes de movimento de preço nas últimas 24 horas.',
      imageUrl: 'https://images.unsplash.com/photo-1642790106117-e829e14a795f?w=300&h=160&fit=crop',
      source: 'CryptoAnalytics',
      date: new Date().toISOString().split('T')[0],
      sentiment: 'neutral',
      url: '#'
    },
    {
      id: 'fallback-2',
      title: 'Mercado de criptomoedas em constante evolução',
      summary: 'Investidores acompanham de perto as movimentações do mercado cripto nesta semana.',
      imageUrl: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=300&h=160&fit=crop',
      source: 'MarketWatch',
      date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      sentiment: 'neutral',
      url: '#'
    }
  ];
};

export const clearNewsCache = () => {
  newsCache.clear();
};