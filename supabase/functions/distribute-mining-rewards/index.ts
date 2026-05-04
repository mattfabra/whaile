import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RewardCalculation {
  userId: string;
  positionId: string;
  poolId: string;
  amount: number;
  apy: number;
  boostMultiplier: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Authorization: only Supabase cron with the shared CRON_SECRET may invoke
  const cronSecret = Deno.env.get('CRON_SECRET');
  const callerSecret = req.headers.get('x-cron-secret');
  if (!cronSecret || callerSecret !== cronSecret) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Starting reward distribution...');

    // Get all active liquidity positions
    const { data: positions, error: positionsError } = await supabase
      .from('positions')
      .select(`
        id,
        user_id,
        pool_id,
        amount,
        apy,
        opened_at,
        pools (
          name,
          token0_symbol,
          token1_symbol
        )
      `)
      .eq('position_type', 'liquidity')
      .eq('is_active', true);

    if (positionsError) {
      console.error('Error fetching positions:', positionsError);
      throw positionsError;
    }

    console.log(`Found ${positions?.length || 0} active positions`);

    const rewardCalculations: RewardCalculation[] = [];
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    for (const position of positions || []) {
      // Calculate days since last reward or position opening
      const { data: lastReward } = await supabase
        .from('liquidity_mining_rewards')
        .select('period_end')
        .eq('position_id', position.id)
        .order('period_end', { ascending: false })
        .limit(1)
        .single();

      const periodStart = lastReward ? new Date(lastReward.period_end) : new Date(position.opened_at);
      const durationDays = Math.max(0, (now.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24));

      if (durationDays < 1) {
        console.log(`Skipping position ${position.id} - less than 1 day since last reward`);
        continue;
      }

      // Get boost multiplier
      const { data: boosts } = await supabase
        .from('mining_boosts')
        .select('multiplier')
        .eq('user_id', position.user_id)
        .eq('is_active', true)
        .or(`end_date.is.null,end_date.gt.${now.toISOString()}`);

      const boostMultiplier = boosts?.reduce((sum, b) => sum + parseFloat(b.multiplier.toString()), 0) || 1.0;

      // Calculate rewards using the database function
      const { data: rewardAmount, error: calcError } = await supabase
        .rpc('calculate_mining_rewards', {
          p_user_id: position.user_id,
          p_position_id: position.id,
          p_duration_days: durationDays
        });

      if (calcError) {
        console.error('Error calculating rewards:', calcError);
        continue;
      }

      const rewards = parseFloat(rewardAmount || '0');

      if (rewards > 0) {
        rewardCalculations.push({
          userId: position.user_id,
          positionId: position.id,
          poolId: position.pool_id,
          amount: rewards,
          apy: parseFloat(position.apy?.toString() || '0'),
          boostMultiplier
        });

        console.log(`Calculated ${rewards} WHAILE for position ${position.id}`);
      }
    }

    console.log(`Calculated rewards for ${rewardCalculations.length} positions`);

    // Insert rewards into database
    const rewardInserts = rewardCalculations.map(calc => ({
      user_id: calc.userId,
      position_id: calc.positionId,
      pool_id: calc.poolId,
      reward_amount: calc.amount,
      reward_token: 'WHAILE',
      claimed: false,
      period_start: oneDayAgo.toISOString(),
      period_end: now.toISOString(),
      apy: calc.apy,
      boost_multiplier: calc.boostMultiplier
    }));

    if (rewardInserts.length > 0) {
      const { error: insertError } = await supabase
        .from('liquidity_mining_rewards')
        .insert(rewardInserts);

      if (insertError) {
        console.error('Error inserting rewards:', insertError);
        throw insertError;
      }

      console.log(`Successfully inserted ${rewardInserts.length} reward records`);
    }

    // Update pending rewards on positions
    for (const calc of rewardCalculations) {
      const { data: position } = await supabase
        .from('positions')
        .select('pending_rewards')
        .eq('id', calc.positionId)
        .single();

      const currentPending = parseFloat(position?.pending_rewards?.toString() || '0');
      const newPending = currentPending + calc.amount;

      await supabase
        .from('positions')
        .update({ pending_rewards: newPending })
        .eq('id', calc.positionId);
    }

    // Log distribution history
    const totalRewards = rewardCalculations.reduce((sum, r) => sum + r.amount, 0);
    
    if (totalRewards > 0) {
      await supabase
        .from('reward_distribution_history')
        .insert({
          total_rewards_distributed: totalRewards,
          total_recipients: rewardCalculations.length,
          distribution_timestamp: now.toISOString(),
          period_start: oneDayAgo.toISOString(),
          period_end: now.toISOString(),
          metadata: {
            average_boost: rewardCalculations.reduce((sum, r) => sum + r.boostMultiplier, 0) / rewardCalculations.length
          }
        });
    }

    return new Response(
      JSON.stringify({
        success: true,
        totalRewards,
        recipientCount: rewardCalculations.length,
        distributionTime: now.toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Error distributing rewards:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
