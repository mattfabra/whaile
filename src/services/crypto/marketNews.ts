
import { MarketNews } from './types';

// Simulated market news and events for 2025
export const getMarketNews = (): MarketNews[] => {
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
