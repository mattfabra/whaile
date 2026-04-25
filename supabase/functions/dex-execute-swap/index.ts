import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Rate limiting map: IP -> { count, resetTime }
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 10; // requests per minute
const RATE_LIMIT_WINDOW = 60000; // 1 minute in ms

const checkRateLimit = (ip: string): boolean => {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }

  if (record.count >= RATE_LIMIT) {
    return false;
  }

  record.count++;
  return true;
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Rate limiting
    const clientIP = req.headers.get('x-forwarded-for') || 'unknown';
    if (!checkRateLimit(clientIP)) {
      return new Response(
        JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      console.error('[SWAP] Missing authorization header')
      return new Response(
        JSON.stringify({ error: 'Authorization header required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { tokenIn, tokenOut, amountIn, minimumAmountOut } = await req.json()

    // Input validation
    if (!tokenIn || !tokenOut || !amountIn || !minimumAmountOut) {
      console.error('[SWAP] Missing required parameters')
      return new Response(
        JSON.stringify({ error: 'Missing required parameters' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate amounts are positive numbers
    const amountInNum = parseFloat(amountIn);
    const minimumAmountOutNum = parseFloat(minimumAmountOut);
    
    if (isNaN(amountInNum) || amountInNum <= 0) {
      console.error('[SWAP] Invalid amountIn:', amountIn)
      return new Response(
        JSON.stringify({ error: 'Invalid amount input' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (isNaN(minimumAmountOutNum) || minimumAmountOutNum < 0) {
      console.error('[SWAP] Invalid minimumAmountOut:', minimumAmountOut)
      return new Response(
        JSON.stringify({ error: 'Invalid minimum amount output' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('[SWAP] Executing swap:', { tokenIn, tokenOut, amountIn, minimumAmountOut })

    // Get user from auth header
    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''))
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'User not authenticated' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get swap quote first
    const quoteResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/dex-swap-quote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`
      },
      body: JSON.stringify({ tokenIn, tokenOut, amountIn })
    })

    const quote = await quoteResponse.json()
    if (!quoteResponse.ok || quote.error) {
      return new Response(
        JSON.stringify({ error: quote.error || 'Unable to get swap quote' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check slippage
    if (parseFloat(quote.amountOut) < parseFloat(minimumAmountOut)) {
      return new Response(
        JSON.stringify({ error: 'Slippage tolerance exceeded' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { data: pools } = await supabase
      .rpc('get_pool_by_tokens', { 
        p_token0: tokenIn, 
        p_token1: tokenOut 
      })

    if (!pools || pools.length === 0) {
      console.error('[SWAP] Pool not found for tokens:', tokenIn, tokenOut)
      return new Response(
        JSON.stringify({ error: 'Pool not found for this token pair' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const pool = pools[0]
    console.log('[SWAP] Found pool:', pool.id)

    // Calculate new reserves
    let newReserve0: number, newReserve1: number
    
    if (pool.token0_symbol === tokenIn) {
      newReserve0 = pool.reserve0 + parseFloat(amountIn)
      newReserve1 = pool.reserve1 - parseFloat(quote.amountOut)
    } else {
      newReserve0 = pool.reserve0 - parseFloat(quote.amountOut)
      newReserve1 = pool.reserve1 + parseFloat(amountIn)
    }

    // Validate constant product formula (x * y >= k)
    const oldK = pool.reserve0 * pool.reserve1
    const newK = newReserve0 * newReserve1
    
    if (newK < oldK * 0.99) { // Allow 1% tolerance for rounding
      return new Response(
        JSON.stringify({ error: 'Invalid swap: constant product violated' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Ensure reserves don't go negative
    if (newReserve0 <= 0 || newReserve1 <= 0) {
      return new Response(
        JSON.stringify({ error: 'Insufficient liquidity in pool' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Update pool reserves
    const { error: updateError } = await supabase
      .from('pools')
      .update({
        reserve0: newReserve0,
        reserve1: newReserve1,
        volume_24h: pool.volume_24h + parseFloat(amountIn),
        updated_at: new Date().toISOString()
      })
      .eq('id', pool.id)

    if (updateError) {
      console.error('[SWAP] Pool update error:', updateError)
      throw updateError
    }

    console.log('[SWAP] Pool reserves updated successfully')

    // Record transaction
    const { error: transactionError } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        transaction_type: 'swap',
        from_asset: tokenIn,
        to_asset: tokenOut,
        from_amount: parseFloat(amountIn),
        to_amount: parseFloat(quote.amountOut),
        price: parseFloat(quote.amountOut) / parseFloat(amountIn),
        gas_fee: parseFloat(quote.fee),
        slippage: quote.slippage,
        status: 'confirmed',
        metadata: {
          pool_id: pool.id,
          price_impact: quote.priceImpact
        }
      })

    if (transactionError) {
      console.error('[SWAP] Transaction record error:', transactionError)
      // Don't throw here - pool update already succeeded
    }

    // Mock transaction hash
    const txHash = '0x' + Math.random().toString(16).substr(2, 64)

    console.log('[SWAP] Swap executed successfully:', { txHash, user: user.id })

    return new Response(
      JSON.stringify({ success: true, txHash }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('[SWAP] Error in dex-execute-swap:', error)
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        details: 'Please check your inputs and try again'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})