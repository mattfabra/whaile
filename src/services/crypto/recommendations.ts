
import { RecommendationStyle } from './types';

// Get personalized recommendations based on portfolio analysis
export const getPersonalizedRecommendations = (userPortfolio: string[]): RecommendationStyle => {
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
