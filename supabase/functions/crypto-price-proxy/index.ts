import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { jsonResponse } from "../_shared/jsonResponse.ts"
import { rateLimit } from "../_shared/guard.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const guard = rateLimit(req, corsHeaders, { name: "price-proxy", limit: 120 });
  if (guard) return guard;

  try {
    const url = new URL(req.url);
    const symbol = url.searchParams.get('symbol');
    const days = url.searchParams.get('days') || '1';

    if (!symbol) {
      return new Response(
        JSON.stringify({ error: 'Symbol parameter is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Symbol to CoinGecko ID mapping
    const SYMBOL_TO_ID: Record<string, string> = {
      'BTC': 'bitcoin',
      'ETH': 'ethereum',
      'USDT': 'tether',
      'BNB': 'binancecoin',
      'XRP': 'ripple',
      'SOL': 'solana',
      'ADA': 'cardano',
      'DOGE': 'dogecoin',
      'TRX': 'tron',
      'LINK': 'chainlink',
      'AVAX': 'avalanche-2',
      'XLM': 'stellar'
    };

    const coinId = SYMBOL_TO_ID[symbol.toUpperCase()];
    
    if (!coinId) {
      return new Response(
        JSON.stringify({ error: 'Unsupported cryptocurrency symbol' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Determine interval based on days
    let interval = '';
    const daysNum = parseInt(days);
    
    if (daysNum >= 2 && daysNum <= 90) {
      // CoinGecko automatically provides hourly data for 2-90 days
      interval = '';
    } else if (daysNum > 90) {
      interval = '&interval=daily';
    }

    const coingeckoUrl = `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}${interval}`;
    
    console.log(`Fetching data from: ${coingeckoUrl}`);

    const response = await fetch(coingeckoUrl, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'CryptoApp/1.0'
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('CoinGecko API error:', response.status, errorText);
      
      return new Response(
        JSON.stringify({ 
          error: 'Failed to fetch price data', 
          details: errorText,
          status: response.status 
        }),
        { 
          status: response.status, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const data = await response.json();
    
    console.log(`Successfully fetched ${data.prices?.length || 0} price points for ${symbol}`);

    return await jsonResponse(req, data, { headers: corsHeaders, cacheSeconds: 30 });

  } catch (error) {
    console.error('Proxy error:', error);
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error', 
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});