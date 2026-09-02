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
/**
 * Série aproximada ancorada no preço atual — usada quando o histórico oficial
 * não está disponível (ex.: ações tokenizadas xStocks, que não têm CoinGecko).
 * Determinística por símbolo para não "dançar" a cada render.
 */
export const generateAnchoredChartData = (
  symbol: string,
  days: number,
  currentPrice: number,
  change24hPct = 0,
) => {
  const base = Number.isFinite(currentPrice) && currentPrice > 0 ? currentPrice : 1;
  const now = Date.now();
  const points = days === 1 ? 24 : Math.max(12, days * 4);
  const interval = days === 1 ? 60 * 60 * 1000 : 6 * 60 * 60 * 1000;

  let seed = 0;
  for (let i = 0; i < symbol.length; i++) seed = (seed * 31 + symbol.charCodeAt(i)) % 100000;
  const rand = (i: number) => {
    const x = Math.sin(seed + i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };

  const drift = (change24hPct / 100) * Math.min(1, days);
  const start = base / (1 + drift || 1);
  const data: [number, number][] = [];

  for (let i = 0; i < points; i++) {
    const t = i / (points - 1);
    const noise = (rand(i) - 0.5) * 0.012 * base;
    const price = start + (base - start) * t + noise;
    data.push([now - (points - i - 1) * interval, Math.max(price, base * 0.5)]);
  }
  data[data.length - 1] = [now, base];

  return { prices: data };
};
