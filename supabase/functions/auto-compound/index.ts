import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find all farming deposits with auto_compound enabled
    // where last_compound_at is null or older than 24 hours
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const { data: deposits, error: fetchError } = await supabase
      .from('farming_deposits')
      .select('*')
      .eq('auto_compound', true)
      .eq('pending_compound', false)
      .or(`last_compound_at.is.null,last_compound_at.lt.${twentyFourHoursAgo}`);

    if (fetchError) {
      console.error('[auto-compound] Fetch error:', fetchError);
      return new Response(JSON.stringify({ error: fetchError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!deposits || deposits.length === 0) {
      console.log('[auto-compound] No deposits pending compound');
      return new Response(JSON.stringify({ processed: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Group by wallet + pool to avoid duplicate processing
    const uniqueKeys = new Set<string>();
    const toProcess: { wallet_address: string; pool: string }[] = [];

    for (const deposit of deposits) {
      const key = `${deposit.wallet_address}:${deposit.pool}`;
      if (!uniqueKeys.has(key)) {
        uniqueKeys.add(key);
        toProcess.push({ wallet_address: deposit.wallet_address, pool: deposit.pool });
      }
    }

    // Mark all matching deposits as pending_compound = true
    let processedCount = 0;
    for (const item of toProcess) {
      const { error: updateError } = await supabase
        .from('farming_deposits')
        .update({ pending_compound: true })
        .eq('wallet_address', item.wallet_address)
        .eq('pool', item.pool)
        .eq('auto_compound', true);

      if (updateError) {
        console.error(`[auto-compound] Update error for ${item.wallet_address}/${item.pool}:`, updateError);
      } else {
        processedCount++;
        console.log(`[auto-compound] Marked pending: ${item.wallet_address} / ${item.pool}`);
      }
    }

    console.log(`[auto-compound] Processed ${processedCount} wallet/pool pairs`);

    return new Response(JSON.stringify({ processed: processedCount }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('[auto-compound] Unexpected error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
