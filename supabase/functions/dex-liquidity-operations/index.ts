import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Rate limiting
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 20; // requests per minute
const RATE_LIMIT_WINDOW = 60000;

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
        JSON.stringify({ error: 'Rate limit exceeded' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization header required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { operation, poolId, token0Amount, token1Amount, lpTokens } = await req.json()

    // Input validation
    if (!operation || !poolId) {
      console.error('[LIQUIDITY] Missing required parameters')
      return new Response(
        JSON.stringify({ error: 'Missing required parameters' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (operation !== 'add' && operation !== 'remove') {
      console.error('[LIQUIDITY] Invalid operation:', operation)
      return new Response(
        JSON.stringify({ error: 'Invalid operation. Must be "add" or "remove"' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('[LIQUIDITY] Operation:', { operation, poolId, token0Amount, token1Amount, lpTokens })

    // Get user from auth header
    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''))
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'User not authenticated' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get pool data
    const { data: pool, error: poolError } = await supabase
      .from('pools')
      .select('*')
      .eq('id', poolId)
      .single()

    if (poolError || !pool) {
      return new Response(
        JSON.stringify({ error: 'Pool not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (operation === 'add') {
      // Validate add liquidity amounts
      const token0Num = parseFloat(token0Amount);
      const token1Num = parseFloat(token1Amount);

      if (isNaN(token0Num) || token0Num <= 0 || isNaN(token1Num) || token1Num <= 0) {
        console.error('[LIQUIDITY] Invalid amounts:', { token0Amount, token1Amount })
        return new Response(
          JSON.stringify({ error: 'Invalid liquidity amounts' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Add liquidity
      const lpTokensCalculated = Math.sqrt(token0Num * token1Num)
      console.log('[LIQUIDITY] Adding liquidity, LP tokens:', lpTokensCalculated)

      // Create position record
      const { error: positionError } = await supabase
        .from('positions')
        .insert({
          user_id: user.id,
          pool_id: poolId,
          position_type: 'liquidity',
          asset_symbol: `${pool.token0_symbol}/${pool.token1_symbol}`,
          amount: lpTokensCalculated,
          initial_value: parseFloat(token0Amount) + parseFloat(token1Amount),
          current_value: parseFloat(token0Amount) + parseFloat(token1Amount)
        })

      if (positionError) {
        console.error('Position creation error:', positionError)
        throw positionError
      }

      // Update pool reserves
      const newReserve0 = parseFloat(pool.reserve0.toString()) + parseFloat(token0Amount)
      const newReserve1 = parseFloat(pool.reserve1.toString()) + parseFloat(token1Amount)
      
      // Validate amounts are positive
      if (newReserve0 <= 0 || newReserve1 <= 0) {
        return new Response(
          JSON.stringify({ error: 'Invalid liquidity amounts' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const { error: updateError } = await supabase
        .from('pools')
        .update({
          reserve0: newReserve0,
          reserve1: newReserve1,
          total_value_locked: newReserve0 + newReserve1,
          updated_at: new Date().toISOString()
        })
        .eq('id', poolId)

      if (updateError) {
        console.error('Pool update error:', updateError)
        throw updateError
      }

      // Record transaction
      const { error: txError } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          transaction_type: 'add_liquidity',
          from_asset: pool.token0_symbol,
          to_asset: pool.token1_symbol,
          from_amount: parseFloat(token0Amount),
          to_amount: parseFloat(token1Amount),
          status: 'confirmed',
          metadata: {
            pool_id: poolId,
            lp_tokens: lpTokensCalculated
          }
        })

      if (txError) {
        console.error('Transaction record error:', txError)
      }

      console.log('Liquidity added successfully')

      return new Response(
        JSON.stringify({ 
          success: true, 
          lpTokens: lpTokensCalculated.toString() 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else if (operation === 'remove') {
      // Calculate amounts
      const lpTokensFloat = parseFloat(lpTokens)
      const totalSupply = parseFloat(pool.reserve0.toString()) + parseFloat(pool.reserve1.toString())
      
      if (totalSupply <= 0 || lpTokensFloat <= 0) {
        return new Response(
          JSON.stringify({ error: 'Invalid liquidity parameters' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      
      const share = lpTokensFloat / totalSupply
      
      const token0AmountCalculated = parseFloat(pool.reserve0.toString()) * share
      const token1AmountCalculated = parseFloat(pool.reserve1.toString()) * share
      
      const newReserve0 = parseFloat(pool.reserve0.toString()) - token0AmountCalculated
      const newReserve1 = parseFloat(pool.reserve1.toString()) - token1AmountCalculated
      
      // Validate reserves won't go negative
      if (newReserve0 < 0 || newReserve1 < 0) {
        return new Response(
          JSON.stringify({ error: 'Insufficient liquidity to remove' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Update position
      const { error: positionError } = await supabase
        .from('positions')
        .update({
          is_active: false,
          closed_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('pool_id', poolId)
        .eq('position_type', 'liquidity')

      if (positionError) {
        console.error('Position update error:', positionError)
        throw positionError
      }

      // Update pool reserves
      const { error: updateError } = await supabase
        .from('pools')
        .update({
          reserve0: newReserve0,
          reserve1: newReserve1,
          total_value_locked: newReserve0 + newReserve1,
          updated_at: new Date().toISOString()
        })
        .eq('id', poolId)

      if (updateError) {
        console.error('Pool update error:', updateError)
        throw updateError
      }

      // Record transaction
      const { error: txError } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          transaction_type: 'remove_liquidity',
          from_asset: `${pool.token0_symbol}/${pool.token1_symbol}`,
          to_asset: pool.token0_symbol,
          from_amount: lpTokensFloat,
          to_amount: token0AmountCalculated,
          status: 'confirmed',
          metadata: {
            pool_id: poolId,
            token0_received: token0AmountCalculated,
            token1_received: token1AmountCalculated
          }
        })

      if (txError) {
        console.error('[LIQUIDITY] Transaction record error:', txError)
      }

      console.log('[LIQUIDITY] Liquidity removed successfully')

      return new Response(
        JSON.stringify({ 
          success: true, 
          token0Amount: token0AmountCalculated.toString(),
          token1Amount: token1AmountCalculated.toString()
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Invalid operation' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('[LIQUIDITY] Error in dex-liquidity-operations:', error)
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        details: 'Please check your inputs and try again'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})