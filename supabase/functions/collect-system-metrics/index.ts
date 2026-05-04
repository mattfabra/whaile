import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SystemMetric {
  metric_type: 'system_health' | 'performance' | 'uptime' | 'error' | 'user_activity';
  metric_name: string;
  metric_value: number;
  metadata?: Record<string, any>;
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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const metrics: SystemMetric[] = [];

    // Collect system health metrics
    const startTime = performance.now();
    
    // Database health check
    const { error: dbError } = await supabaseClient
      .from('monitoring_metrics')
      .select('id')
      .limit(1);
    
    const dbLatency = performance.now() - startTime;
    
    metrics.push({
      metric_type: 'system_health',
      metric_name: 'database_latency',
      metric_value: dbLatency,
      metadata: { status: dbError ? 'error' : 'healthy' }
    });

    metrics.push({
      metric_type: 'system_health',
      metric_name: 'database_status',
      metric_value: dbError ? 0 : 1,
      metadata: { error: dbError?.message }
    });

    // Memory usage (approximate for edge function)
    const memoryUsage = Deno.memoryUsage();
    metrics.push({
      metric_type: 'system_health',
      metric_name: 'memory_usage',
      metric_value: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100),
      metadata: {
        heapUsed: memoryUsage.heapUsed,
        heapTotal: memoryUsage.heapTotal
      }
    });

    // API response time
    metrics.push({
      metric_type: 'performance',
      metric_name: 'api_response_time',
      metric_value: dbLatency,
      metadata: { endpoint: '/collect-system-metrics' }
    });

    // Count active users (last 5 minutes)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { count: activeUsers } = await supabaseClient
      .from('analytics')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', fiveMinutesAgo);

    metrics.push({
      metric_type: 'user_activity',
      metric_name: 'active_users_5min',
      metric_value: activeUsers || 0,
      metadata: { period: '5_minutes' }
    });

    // Count recent errors (last 15 minutes)
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { count: errorCount } = await supabaseClient
      .from('analytics')
      .select('*', { count: 'exact', head: true })
      .eq('event_name', 'error')
      .gte('created_at', fifteenMinutesAgo);

    metrics.push({
      metric_type: 'error',
      metric_name: 'error_count_15min',
      metric_value: errorCount || 0,
      metadata: { period: '15_minutes' }
    });

    // Uptime check (system is up if we reach here)
    metrics.push({
      metric_type: 'uptime',
      metric_name: 'system_uptime',
      metric_value: 1,
      metadata: { timestamp: new Date().toISOString() }
    });

    // Insert all metrics
    const { error: insertError } = await supabaseClient
      .from('monitoring_metrics')
      .insert(metrics);

    if (insertError) {
      console.error('Error inserting metrics:', insertError);
      throw insertError;
    }

    // Check for critical conditions and create alerts
    const alerts = [];

    if (dbLatency > 1000) {
      alerts.push({
        alert_type: 'warning',
        alert_category: 'performance',
        title: 'High Database Latency',
        message: `Database latency is ${Math.round(dbLatency)}ms, exceeding threshold of 1000ms`,
        metadata: { latency: dbLatency }
      });
    }

    if (dbError) {
      alerts.push({
        alert_type: 'critical',
        alert_category: 'system',
        title: 'Database Connection Error',
        message: `Database health check failed: ${dbError.message}`,
        metadata: { error: dbError.message }
      });
    }

    const memoryPercentage = Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100);
    if (memoryPercentage > 90) {
      alerts.push({
        alert_type: 'critical',
        alert_category: 'system',
        title: 'High Memory Usage',
        message: `Memory usage is at ${memoryPercentage}%, exceeding critical threshold of 90%`,
        metadata: { usage_percentage: memoryPercentage }
      });
    } else if (memoryPercentage > 75) {
      alerts.push({
        alert_type: 'warning',
        alert_category: 'system',
        title: 'Elevated Memory Usage',
        message: `Memory usage is at ${memoryPercentage}%, approaching critical threshold`,
        metadata: { usage_percentage: memoryPercentage }
      });
    }

    if ((errorCount || 0) > 10) {
      alerts.push({
        alert_type: 'warning',
        alert_category: 'error',
        title: 'High Error Rate',
        message: `Detected ${errorCount} errors in the last 15 minutes`,
        metadata: { error_count: errorCount, period: '15_minutes' }
      });
    }

    // Insert alerts if any
    if (alerts.length > 0) {
      await supabaseClient
        .from('monitoring_alerts')
        .insert(alerts);
    }

    return new Response(
      JSON.stringify({
        success: true,
        metrics_collected: metrics.length,
        alerts_created: alerts.length,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error collecting system metrics:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        details: 'Failed to collect system metrics'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
