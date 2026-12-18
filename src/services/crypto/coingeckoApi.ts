import { getXStockBySymbol, isUsdcOnlyStockMint } from '@/config/xstocks';
import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';

import { CryptoPrice } from './types';

const COINGECKO_API_URL = 'https://api.coingecko.com/api/v3';
const PRICE_FETCH_TIMEOUT_MS = 6_000;

const fetchWithTimeout = async (url: string, options?: RequestInit): Promise<Response> => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), PRICE_FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
};

// List of cryptocurrencies we want to track
const CRYPTO_IDS = [
  'bitcoin',
  'wrapped-bitcoin',
  'coinbase-wrapped-btc',
  'ethereum',
  'tether',
  'binancecoin',
  'ripple',
  'solana',
  'cardano',
  'dogecoin',
  'polkadot',
  'matic-network',
  'avalanche-2',
  'chainlink',
  'uniswap',
  'litecoin',
  'tron',
  'stellar',
  'monero',
  'cosmos',
  'aave',
  'near',
  'hyperliquid',
  'zcash',
  'sui',
  'ethena',
  'render-token',
];

// Mapping from CoinGecko IDs to our symbol format
const ID_TO_SYMBOL: Record<string, string> = {
  'bitcoin': 'BTC',
  'wrapped-bitcoin': 'WBTC',
  'coinbase-wrapped-btc': 'CBBTC',
  'ethereum': 'ETH',
  'tether': 'USDT',
  'binancecoin': 'BNB',
  'ripple': 'XRP',
  'solana': 'SOL',
  'cardano': 'ADA',
  'dogecoin': 'DOGE',
  'polkadot': 'DOT',
  'matic-network': 'MATIC',
  'avalanche-2': 'AVAX',
  'chainlink': 'LINK',
  'uniswap': 'UNI',
  'litecoin': 'LTC',
  'tron': 'TRX',
  'stellar': 'XLM',
  'monero': 'XMR',
  'cosmos': 'ATOM',
  'aave': 'AAVE',
  'near': 'wNEAR',
  'hyperliquid': 'HYPE',
  'zcash': 'ZEC',
  'sui': 'SUI',
  'ethena': 'ENA',
  'render-token': 'RENDER',
};

let marketRequest: Promise<CryptoPrice[]> | null = null;
export const fetchCryptoData = (): Promise<CryptoPrice[]> => {
  if (marketRequest) return marketRequest;
  marketRequest = fetchCryptoDataInternal().finally(() => { marketRequest = null; });
  return marketRequest;
};

const fetchCryptoDataInternal = async (): Promise<CryptoPrice[]> => {
  try {
    // Fetch prices with additional data
    const url = `${COINGECKO_API_URL}/coins/markets?vs_currency=usd&ids=${CRYPTO_IDS.join(',')}&order=market_cap_desc&per_page=100&page=1&sparkline=false&price_change_percentage=24h,7d,30d`;
    const response = await fetchWithTimeout(url);
    
    if (!response.ok) {
      console.error('CoinGecko API error:', response.status);
      throw new Error(`CoinGecko API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    const cg: CryptoPrice[] = data.map((coin: any) => ({
      symbol: ID_TO_SYMBOL[coin.id] || coin.symbol.toUpperCase(),
      name: coin.name,
      price: coin.current_price,
      change24h: coin.price_change_percentage_24h,
      change7d: Number.isFinite(Number(coin.price_change_percentage_7d_in_currency))
        ? Number(coin.price_change_percentage_7d_in_currency)
        : null,
      change30d: Number.isFinite(Number(coin.price_change_percentage_30d_in_currency))
        ? Number(coin.price_change_percentage_30d_in_currency)
        : null,
      volume24h: coin.total_volume,
      marketCap: coin.market_cap,
      lastUpdated: coin.last_updated || new Date().toISOString(),
      image: coin.image, // Add the image URL from the API response
    }));
    // A CoinGecko não cobre os tokens da Solana (JUP, BONK, ações...):
    // completa com a Jupiter apenas os símbolos que faltaram.
    const have = new Set(cg.map(p => p.symbol.toUpperCase()));
    const jup = await fetchJupiterFallbackPrices();
    return [...cg, ...jup.filter(p => !have.has(p.symbol.toUpperCase()))];
  } catch (error) {
    console.warn('CoinGecko indisponível, usando cotação Jupiter:', error);
    return fetchJupiterFallbackPrices();
  }
};

// Fallback when CoinGecko rate-limits (429 arrives without CORS headers):
// real prices from Jupiter for the Solana tokens the wallet can hold.
const fetchJupiterFallbackPrices = async (): Promise<CryptoPrice[]> => {
  try {
    const { SOLANA_KNOWN_TOKENS } = await import('@/config/knownTokens');
    const tokens = SOLANA_KNOWN_TOKENS.filter((t: any) => t.address);
    // A API aceita no máximo 50 ids por chamada: consulta em lotes.
    const data: Record<string, any> = {};
    for (let i = 0; i < tokens.length; i += 50) {
      const ids = tokens.slice(i, i + 50).map((t: any) => t.address).join(',');
      try {
        const res = await fetchWithTimeout(`https://lite-api.jup.ag/price/v3?ids=${ids}`);
        if (res.ok) Object.assign(data, await res.json());
      } catch { /* lote falhou: os demais seguem */ }
    }
    const out: CryptoPrice[] = [];
    const seen = new Set<string>();
    for (const t of tokens as any[]) {
      const p = data?.[t.address];
      const sym = String(t.symbol).toUpperCase();
      if (!p?.usdPrice || seen.has(sym)) continue;
      seen.add(sym);
      out.push({
        symbol: sym,
        name: t.name || sym,
        price: p.usdPrice,
        change24h: p.priceChange24h ?? 0,
        volume24h: 0,
        marketCap: 0,
        lastUpdated: new Date().toISOString(),
      } as CryptoPrice);
    }
    // Variantes de Bitcoin na Solana também respondem pela cotação 'BTC'.
    if (!seen.has('BTC')) {
      const btc = out.find(p => p.symbol === 'CBBTC' || p.symbol === 'WBTC');
      if (btc) out.push({ ...btc, symbol: 'BTC', name: 'Bitcoin' });
    }
    return out;
  } catch (e) {
    console.error('Error fetching fallback prices:', e);
    return [];
  }
};

export const SYMBOL_TO_ID: Record<string, string> = Object.entries(ID_TO_SYMBOL).reduce(
  (acc, [id, symbol]) => {
    acc[symbol] = id;
    return acc;
  },
  {} as Record<string, string>
);
SYMBOL_TO_ID.ONDO = 'ondo-finance';
SYMBOL_TO_ID.WXRP = 'ripple';
SYMBOL_TO_ID.WNEAR = 'near';
SYMBOL_TO_ID.NEAR = 'near';
SYMBOL_TO_ID.HYPE = 'hyperliquid';
SYMBOL_TO_ID.RNDR = 'render-token';
SYMBOL_TO_ID.WUNI = 'uniswap';

/** Real Jupiter on-chain price candles by mint (close prices, USD). Never fills gaps. */
export const fetchJupiterMintHistory = async (mint: string, days: number): Promise<[number, number][]> => {
  const d = Number.isFinite(days) && days > 0 ? days : 1;
  const [interval, candles] = d <= 1 ? ['15_MINUTE', 96] : d <= 7 ? ['1_HOUR', 168] : d <= 30 ? ['4_HOUR', 180] : ['1_DAY', Math.min(d, 365)];
  const url = `https://datapi.jup.ag/v2/charts/${encodeURIComponent(mint)}?interval=${interval}&to=${Date.now()}&candles=${candles}&type=price&quote=usd`;
  const res = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Jupiter chart ${res.status}`);
  const data = await res.json();
  const list = Array.isArray(data?.candles) ? data.candles : [];
  return list
    .filter((c: { time?: unknown; close?: unknown }) => Number.isFinite(c?.time) && Number.isFinite(c?.close) && (c.close as number) > 0)
    .map((c: { time: number; close: number }) => [c.time * 1000, c.close] as [number, number]);
};

/** True when a series has too few real samples inside the requested window to draw a chart. */
export const isSparseHistory = (prices: [number, number][], days: number, now = Date.now()): boolean => {
  const d = Number.isFinite(days) && days > 0 ? days : 1;
  const from = now - d * 24 * 60 * 60 * 1000;
  return prices.filter(([ts]) => ts >= from).length < 8;
};

/** Real market history of a Solana token by its address (CoinGecko). Never fills gaps. */
const fetchContractMarketHistory = async (mint: string, days: number): Promise<[number, number][]> => {
  const d = Number.isFinite(days) && days > 0 ? days : 1;
  const url = `https://api.coingecko.com/api/v3/coins/solana/contract/${encodeURIComponent(mint)}/market_chart?vs_currency=usd&days=${d}${d > 90 ? '&interval=daily' : ''}`;
  const res = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Market history ${res.status}`);
  const data = await res.json();
  return (Array.isArray(data?.prices) ? data.prices : []).filter(
    (p: unknown) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && p[1] > 0,
  ) as [number, number][];
};

export const fetchPriceHistory = async (symbol: string, days: number = 1) => {
  try {
    // xStocks have no CoinGecko coin id; their history is resolved by Solana mint.
    const xstock = getXStockBySymbol(symbol);
    // Ações negociadas por cotação direta (Ondo) têm candles on-chain raros e defasados:
    // para elas vale o histórico real de mercado do token, lido pelo servidor.
    const marketFirst = !!xstock && isUsdcOnlyStockMint(xstock.mint);
    if (xstock && !marketFirst) {
      const direct = await fetchJupiterMintHistory(xstock.mint, days).catch(() => null);
      if (direct && !isSparseHistory(direct, days)) return { prices: direct, market_caps: [], total_volumes: [] };
    }
    const mintParam = xstock ? `&mint=${encodeURIComponent(xstock.mint)}${marketFirst ? '&market=1' : ''}` : '';
    // Use Supabase Edge Function proxy to bypass CORS
    const proxyUrl = `https://ugbpfywxmeiiouwjoowz.supabase.co/functions/v1/crypto-price-proxy?symbol=${encodeURIComponent(symbol)}&days=${days}${mintParam}`;
    
    const response = await fetchWithTimeout(proxyUrl, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      // Also tolerate older deployed proxies that reject unknown wallet tokens.
      if (response.status === 400 && errorData.error === 'Unsupported cryptocurrency symbol') {
        return { prices: [], market_caps: [], total_volumes: [], unavailable: true };
      }
      throw new Error(`API Error ${response.status}: ${errorData.error || 'Failed to fetch'}`);
    }

    const data = await response.json();
    
    if (!data.prices || !Array.isArray(data.prices)) {
      throw new Error('Invalid data format received from API');
    }

    // Ainda sem amostras no período: lê o histórico real de mercado do token pelo endereço dele.
    if (xstock && data.source !== 'market' && (marketFirst || isSparseHistory(data.prices, days))) {
      const market = await fetchContractMarketHistory(xstock.mint, days).catch(() => []);
      if (!isSparseHistory(market, days)) return { prices: market, market_caps: [], total_volumes: [] };
    }

    return data;
  } catch (error) {
    // Read-only fallback for CoinGecko/proxy failures, including throttling.
    // Resolve actual Solana identity, not a guessed provider symbol.
    const upper = symbol.toUpperCase();
    let mint = getXStockBySymbol(symbol)?.mint || SOLANA_KNOWN_TOKENS.find(t => t.symbol.toUpperCase() === upper)?.address;
    if (!mint) {
      const { jupiterService } = await import('@/services/solana/jupiterService');
      mint = jupiterService.getTokenMint(symbol) ?? undefined;
    }
    if (mint) {
      const prices = await fetchJupiterMintHistory(mint, days).catch(() => []);
      if (prices.length > 0) return { prices, market_caps: [], total_volumes: [] };
    }
    console.warn('Histórico indisponível nas fontes reais:', error);
    throw error;
  }
};

// Enhanced version for chart data with better formatting
export const fetchPriceHistoryForChart = async (symbol: string, days: number) => {
  const result = await fetchPriceHistory(symbol, days);
  
  if (!result.prices || result.prices.length === 0) {
    return { chartData: [], error: 'No price data available' };
  }
  
  const chartData = result.prices.map(([timestamp, price]) => ({
    timestamp,
    price,
    date: new Date(timestamp).toISOString().split('T')[0],
    time: new Date(timestamp).toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }));
  
  return { chartData, error: null };
};
