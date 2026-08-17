import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { jsonResponse } from '../_shared/jsonResponse.ts';
import { rateLimit } from "../_shared/guard.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PriceData {
  [key: string]: {
    usd: number;
    usd_24h_change: number;
  };
}

interface TokenPrice {
  symbol: string;
  price: number;
  change24h: number;
  confidence: number;
  source: string;
}

const COINGECKO_API_BASE = 'https://api.coingecko.com/api/v3';

// Mapping of token symbols to CoinGecko IDs
const TOKEN_ID_MAP: { [key: string]: string } = {
  'BTC': 'bitcoin',
  'ETH': 'ethereum',
  'USDT': 'tether',
  'BNB': 'binancecoin',
  'USDC': 'usd-coin',
  'XRP': 'ripple',
  'ADA': 'cardano',
  'SOL': 'solana',
  'DOT': 'polkadot',
  'DOGE': 'dogecoin',
  'AVAX': 'avalanche-2',
  'SHIB': 'shiba-inu',
  'MATIC': 'matic-network',
  'LTC': 'litecoin',
  'UNI': 'uniswap',
  'LINK': 'chainlink',
  'ATOM': 'cosmos',
  'XLM': 'stellar',
  'BCH': 'bitcoin-cash',
  'ALGO': 'algorand'
};

export default async function handler(req: Request) {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const guard = rateLimit(req, corsHeaders, { name: "price-oracle", limit: 120 });
  if (guard) return guard;

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const url = new URL(req.url);
    const symbols = url.searchParams.get('symbols')?.split(',') || Object.keys(TOKEN_ID_MAP);
    const forceRefresh = url.searchParams.get('force') === 'true';

    console.log(`Fetching prices for symbols: ${symbols.join(', ')}`);

    // Check if we have recent data (last 5 minutes) unless force refresh
    if (!forceRefresh) {
      const { data: recentPrices } = await supabase
        .from('price_oracles')
        .select('*')
        .in('token_symbol', symbols)
        .eq('oracle_type', 'coingecko')
        .gte('last_updated', new Date(Date.now() - 5 * 60 * 1000).toISOString());

      if (recentPrices && recentPrices.length === symbols.length) {
        console.log('Using cached prices');
        const prices: TokenPrice[] = recentPrices.map(p => ({
          symbol: p.token_symbol,
          price: parseFloat(p.price),
          change24h: parseFloat(p.metadata?.change24h || '0'),
          confidence: parseFloat(p.confidence_score),
          source: 'coingecko_cached'
        }));

        return await jsonResponse(req, { prices }, { headers: corsHeaders, cacheSeconds: 30 });
      }
    }

    // Fetch fresh data from CoinGecko
    const coinIds = symbols.map(symbol => TOKEN_ID_MAP[symbol.toUpperCase()]).filter(Boolean);
    
    if (coinIds.length === 0) {
      throw new Error('No valid token symbols provided');
    }

    const response = await fetch(
      `${COINGECKO_API_BASE}/simple/price?ids=${coinIds.join(',')}&vs_currencies=usd&include_24hr_change=true`,
      {
        headers: {
          'Accept': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`CoinGecko API error: ${response.status}`);
    }

    const data: PriceData = await response.json();
    console.log('CoinGecko response:', data);

    const prices: TokenPrice[] = [];

    // Process each token
    const nowIso = new Date().toISOString();
    const rowsToUpsert: Record<string, unknown>[] = [];

    for (const symbol of symbols) {
      const tokenId = TOKEN_ID_MAP[symbol.toUpperCase()];
      if (!tokenId || !data[tokenId]) {
        console.warn(`No price data for ${symbol}`);
        continue;
      }

      const tokenData = data[tokenId];
      const price = tokenData.usd;
      const change24h = tokenData.usd_24h_change || 0;

      prices.push({
        symbol: symbol.toUpperCase(),
        price,
        change24h,
        confidence: 0.95, // High confidence for CoinGecko data
        source: 'coingecko'
      });

      rowsToUpsert.push({
        token_symbol: symbol.toUpperCase(),
        oracle_type: 'coingecko',
        price: price.toString(),
        confidence_score: 0.95,
        last_updated: nowIso,
        metadata: {
          change24h: change24h.toString(),
          source: 'coingecko_api'
        },
        is_active: true
      });
    }

    // Escrita em lote: 1 chamada ao banco em vez de 1 por token
    if (rowsToUpsert.length > 0) {
      const { error: upsertError } = await supabase
        .from('price_oracles')
        .upsert(rowsToUpsert, { onConflict: 'token_symbol,oracle_type' });
      if (upsertError) console.error('price_oracles upsert error:', upsertError.message);
    }

    console.log(`Updated ${prices.length} token prices`);

    return await jsonResponse(req, {
      prices,
      updated_at: nowIso,
      source: 'coingecko'
    }, { headers: corsHeaders, cacheSeconds: 30 });

  } catch (error) {
    console.error('Price oracle error:', error);
    
    return new Response(JSON.stringify({ 
      error: 'Failed to fetch prices',
      details: error instanceof Error ? error.message : 'Unknown error'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}