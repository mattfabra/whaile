import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'
import { rateLimit } from "../_shared/guard.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const guard = rateLimit(req, corsHeaders, { name: "swap-quote", limit: 120 });
  if (guard) return guard;

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )

    const { tokenIn, tokenOut, amountIn } = await req.json()

    console.log('Getting swap quote for:', { tokenIn, tokenOut, amountIn })

    // Find pool for token pair
    const { data: pools, error: poolError } = await supabase
      .rpc('get_pool_by_tokens', { 
        p_token0: tokenIn, 
        p_token1: tokenOut 
      })

    if (poolError) {
      console.error('Pool error:', poolError)
      throw poolError
    }

    if (!pools || pools.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No pool found for token pair' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const pool = pools[0]
    console.log('Found pool:', pool)

    // Calculate swap output
    const { data: swapData, error: swapError } = await supabase
      .rpc('calculate_swap_output', {
        p_pool_id: pool.id,
        p_amount_in: parseFloat(amountIn),
        p_token_in: tokenIn
      })

    if (swapError) {
      console.error('Swap calculation error:', swapError)
      throw swapError
    }

    if (!swapData || swapData.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Failed to calculate swap output' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const swapResult = swapData[0]
    const slippage = 0.5 // 0.5% default slippage
    const minimumReceived = swapResult.amount_out * (1 - slippage / 100)

    const quote = {
      amountIn,
      amountOut: swapResult.amount_out.toString(),
      priceImpact: swapResult.price_impact,
      slippage,
      fee: swapResult.fee.toString(),
      route: [tokenIn, tokenOut],
      minimumReceived: minimumReceived.toString(),
      poolId: pool.id
    }

    console.log('Calculated quote:', quote)

    return new Response(
      JSON.stringify(quote),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error in dex-swap-quote:', error)
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})