// Fallback chart data for when API is unavailable
export const generateFallbackChartData = (symbol: string, days: number = 1) => {
  const now = Date.now();
  const points = days === 1 ? 24 : days * 4; // 24 points for 1 day, 4 per day for longer periods
  const interval = days === 1 ? 60 * 60 * 1000 : 6 * 60 * 60 * 1000; // 1 hour or 6 hours
  
  // Base prices for different cryptocurrencies
  const basePrices: Record<string, number> = {
    'BTC': 65000,
    'ETH': 3500,
    'USDT': 1.00,
    'BNB': 350,
    'XRP': 0.60,
    'SOL': 150,
    'ADA': 0.45,
    'DOGE': 0.08,
    'TRX': 0.11,
    'LINK': 15,
    'AVAX': 35,
    'XLM': 0.12
  };

  const basePrice = basePrices[symbol.toUpperCase()] || 100;
  const data: [number, number][] = [];

  for (let i = 0; i < points; i++) {
    const timestamp = now - (points - i - 1) * interval;
    // Generate realistic price movements (±2% variation)
    const variation = (Math.random() - 0.5) * 0.04; // ±2%
    const trendFactor = Math.sin(i / points * Math.PI * 2) * 0.01; // Slight trend
    const price = basePrice * (1 + variation + trendFactor);
    
    data.push([timestamp, price]);
  }

  return { prices: data };
};