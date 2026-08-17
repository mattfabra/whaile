import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { requireMachineCaller } from "../_shared/guard.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TokenPrice {
  symbol: string;
  price: number;
  volume24h?: number;
  change24h?: number;
  source: string;
}

// CoinGecko token ID mapping
const TOKEN_ID_MAP: Record<string, string> = {
  'BTC': 'bitcoin',
  'WBTC': 'wrapped-bitcoin',
  'ETH': 'ethereum',
  'WETH': 'weth',
  'USDC': 'usd-coin',
  'USDT': 'tether',
  'DAI': 'dai',
  'LINK': 'chainlink',
  'UNI': 'uniswap',
  'AAVE': 'aave',
  'MATIC': 'matic-network',
  'BNB': 'binancecoin'
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const guard = requireMachineCaller(req, corsHeaders);
  if (guard) return guard;

  try {
    console.log('🔄 [Update Prices] Starting price update job...');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 1. Get all unique tokens from active pools
    const { data: pools, error: poolsError } = await supabase
      .from('pools')
      .select('token0_symbol, token1_symbol')
      .eq('is_active', true)
      .eq('pool_type', 'swap');

    if (poolsError) {
      throw new Error(`Failed to fetch pools: ${poolsError.message}`);
    }

    // Extract unique token symbols
    const tokenSymbols = new Set<string>();
    pools?.forEach((pool) => {
      tokenSymbols.add(pool.token0_symbol);
      tokenSymbols.add(pool.token1_symbol);
    });

    const symbols = Array.from(tokenSymbols);
    console.log(`📊 [Update Prices] Found ${symbols.length} unique tokens:`, symbols);

    // 2. Fetch prices from CoinGecko (leitura em lote + 1 requisição só)
    const prices: TokenPrice[] = [];
    const nowIso = new Date().toISOString();

    // 2a. Uma leitura de cache para todos os símbolos
    const { data: cachedRows } = await supabase
      .from('price_oracles')
      .select('*')
      .in('symbol', symbols)
      .gte('last_updated', new Date(Date.now() - 5 * 60 * 1000).toISOString());

    const cachedBySymbol = new Map((cachedRows || []).map((r: any) => [r.symbol, r]));
    const toFetch: string[] = [];

    for (const symbol of symbols) {
      const tokenId = TOKEN_ID_MAP[symbol.toUpperCase()];
      if (!tokenId) {
        console.warn(`No CoinGecko ID for ${symbol}`);
        continue;
      }
      const cached = cachedBySymbol.get(symbol);
      if (cached) {
        prices.push({
          symbol,
          price: parseFloat(cached.price.toString()),
          volume24h: parseFloat(cached.volume_24h?.toString() || '0'),
          change24h: parseFloat(cached.change_24h?.toString() || '0'),
          source: 'cache'
        });
        continue;
      }
      toFetch.push(symbol);
    }

    // 2b. Uma única chamada à CoinGecko para todos os símbolos que faltam
    if (toFetch.length > 0) {
      const ids = toFetch.map((s) => TOKEN_ID_MAP[s.toUpperCase()]).filter(Boolean).join(',');
      try {
        const response = await fetch(
          `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_vol=true&include_24hr_change=true`
        );

        if (!response.ok) {
          console.error('CoinGecko API error:', response.status);
        } else {
          const data = await response.json();
          const oracleRows: Record<string, unknown>[] = [];

          for (const symbol of toFetch) {
            const tokenId = TOKEN_ID_MAP[symbol.toUpperCase()];
            const priceData = data?.[tokenId];
            if (!priceData?.usd) continue;

            prices.push({
              symbol,
              price: priceData.usd,
              volume24h: priceData.usd_24h_vol || 0,
              change24h: priceData.usd_24h_change || 0,
              source: 'coingecko'
            });

            oracleRows.push({
              symbol,
              price: priceData.usd,
              volume_24h: priceData.usd_24h_vol || 0,
              change_24h: priceData.usd_24h_change || 0,
              last_updated: nowIso
            });
          }

          // Escrita em lote: 1 upsert em vez de 1 por token
          if (oracleRows.length > 0) {
            const { error: oracleError } = await supabase.from('price_oracles').upsert(oracleRows);
            if (oracleError) console.error('price_oracles upsert error:', oracleError.message);
          }
        }
      } catch (error) {
        console.error('Error fetching prices:', error);
      }
    }

    // 3. Save to price_history
    if (prices.length > 0) {
      const { error: historyError } = await supabase
        .from('price_history')
        .insert(
          prices.map(p => ({
            asset_symbol: p.symbol,
            price: p.price,
            volume_24h: p.volume24h,
            timestamp: new Date().toISOString()
          }))
        );

      if (historyError) {
        console.error('❌ [Update Prices] Error saving to price_history:', historyError);
      } else {
        console.log(`💾 [Update Prices] Saved ${prices.length} prices to history`);
      }
    }

    // 4. Update pool TVL and APY
    const priceMap = new Map(prices.map(p => [p.symbol, p.price]));
    
    const { data: poolsToUpdate } = await supabase
      .from('pools')
      .select('*')
      .eq('is_active', true)
      .eq('pool_type', 'swap');

    if (poolsToUpdate) {
      for (const pool of poolsToUpdate) {
        try {
          const token0Price = priceMap.get(pool.token0_symbol) || 0;
          const token1Price = priceMap.get(pool.token1_symbol) || 0;

          if (token0Price && token1Price) {
            const reserve0 = parseFloat(pool.reserve0 || '0');
            const reserve1 = parseFloat(pool.reserve1 || '0');
            const tvl = (reserve0 * token0Price) + (reserve1 * token1Price);

            // Calculate APY based on fees and volume
            const volume24h = parseFloat(pool.volume_24h || '0');
            const feeRate = parseFloat(pool.fee_rate || '0.003');
            const dailyFees = volume24h * feeRate;
            const yearlyFees = dailyFees * 365;
            const apy = tvl > 0 ? (yearlyFees / tvl) * 100 : 0;

            await supabase
              .from('pools')
              .update({
                total_value_locked: tvl,
                apy: apy
              })
              .eq('id', pool.id);

            console.log(`📈 [Update Prices] Updated pool ${pool.token0_symbol}/${pool.token1_symbol}: TVL=$${tvl.toFixed(2)}, APY=${apy.toFixed(2)}%`);
          }
        } catch (error) {
          console.error(`❌ [Update Prices] Error updating pool ${pool.id}:`, error);
        }
      }
    }

    const result = {
      success: true,
      updated: prices.length,
      tokens: prices.map(p => ({ symbol: p.symbol, price: p.price, source: p.source })),
      timestamp: new Date().toISOString()
    };

    console.log(`✅ [Update Prices] Job completed: ${prices.length} prices updated`);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('❌ [Update Prices] Fatal error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
