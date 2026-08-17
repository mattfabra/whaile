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

  const guard = rateLimit(req, corsHeaders, { name: "dex-analytics", limit: 60 });
  if (guard) return guard;

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )

    const url = new URL(req.url)
    const type = url.searchParams.get('type') || 'overview'

    console.log('Getting DEX analytics:', { type })

    if (type === 'overview') {
      // Get pool analytics
      const { data: pools, error: poolsError } = await supabase
        .from('pools')
        .select('total_value_locked, volume_24h, fees_24h')
        .eq('pool_type', 'swap')
        .eq('is_active', true)

      if (poolsError) {
        console.error('Pools analytics error:', poolsError)
        throw poolsError
      }

      const stats = pools.reduce(
        (acc, pool) => ({
          totalValueLocked: acc.totalValueLocked + (pool.total_value_locked || 0),
          volume24h: acc.volume24h + (pool.volume_24h || 0),
          fees24h: acc.fees24h + (pool.fees_24h || 0),
          totalPools: acc.totalPools + 1
        }),
        { totalValueLocked: 0, volume24h: 0, fees24h: 0, totalPools: 0 }
      )

      return new Response(
        JSON.stringify(stats),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (type === 'pools') {
      // Get all active pools with stats
      const { data: pools, error: poolsError } = await supabase
        .from('pools')
        .select('*')
        .eq('pool_type', 'swap')
        .eq('is_active', true)
        .order('total_value_locked', { ascending: false })

      if (poolsError) {
        console.error('Pools data error:', poolsError)
        throw poolsError
      }

      const formattedPools = pools.map(pool => ({
        id: pool.id,
        name: `${pool.token0_symbol}/${pool.token1_symbol}`,
        token0: {
          symbol: pool.token0_symbol,
          address: pool.token0_address,
          reserve: pool.reserve0
        },
        token1: {
          symbol: pool.token1_symbol,
          address: pool.token1_address,
          reserve: pool.reserve1
        },
        tvl: pool.total_value_locked || 0,
        volume24h: pool.volume_24h || 0,
        fees24h: pool.fees_24h || 0,
        apy: pool.apy || 0,
        feeRate: pool.fee_rate || 0.003
      }))

      return new Response(
        JSON.stringify(formattedPools),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (type === 'transactions') {
      const limit = parseInt(url.searchParams.get('limit') || '50')
      
      // Get recent swap transactions
      const { data: transactions, error: transactionsError } = await supabase
        .from('transactions')
        .select('*')
        .eq('transaction_type', 'swap')
        .order('created_at', { ascending: false })
        .limit(limit)

      if (transactionsError) {
        console.error('Transactions error:', transactionsError)
        throw transactionsError
      }

      const formattedTransactions = transactions.map(tx => ({
        id: tx.id,
        hash: tx.tx_hash,
        type: tx.transaction_type,
        fromAsset: tx.from_asset,
        toAsset: tx.to_asset,
        fromAmount: tx.from_amount,
        toAmount: tx.to_amount,
        price: tx.price,
        gasFee: tx.gas_fee,
        slippage: tx.slippage,
        status: tx.status,
        timestamp: tx.created_at,
        metadata: tx.metadata
      }))

      return new Response(
        JSON.stringify(formattedTransactions),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Invalid analytics type' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error in dex-analytics:', error)
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})