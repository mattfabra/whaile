import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SecurityEvent {
  action: 'log_activity' | 'check_suspicious' | 'get_alerts' | 'resolve_alert';
  activityType?: string;
  details?: Record<string, any>;
  alertId?: string;
}

interface SuspiciousPattern {
  type: string;
  threshold: number;
  timeWindow: number; // in minutes
}

const SUSPICIOUS_PATTERNS: SuspiciousPattern[] = [
  { type: 'failed_login', threshold: 5, timeWindow: 15 },
  { type: 'large_transaction', threshold: 3, timeWindow: 60 },
  { type: 'multiple_devices', threshold: 3, timeWindow: 30 },
  { type: 'unusual_location', threshold: 2, timeWindow: 60 },
  { type: 'rapid_transactions', threshold: 10, timeWindow: 5 },
];

const handler = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { action, activityType, details, alertId }: SecurityEvent = await req.json();

    console.log(`[SECURITY] Processing action: ${action} for user: ${user.id}`);

    switch (action) {
      case 'log_activity': {
        if (!activityType) {
          throw new Error('Missing activity type');
        }

        // Get user's IP address
        const ipAddress = req.headers.get('x-forwarded-for') || 
                         req.headers.get('x-real-ip') || 
                         'unknown';

        // Log the activity
        await logActivity(supabase, user.id, activityType, details || {}, ipAddress);

        // Check for suspicious patterns
        const isSuspicious = await checkSuspiciousActivity(
          supabase, 
          user.id, 
          activityType, 
          ipAddress
        );

        if (isSuspicious) {
          console.log(`[SECURITY] Suspicious activity detected for user ${user.id}`);
          
          // Create alert
          await createSuspiciousAlert(
            supabase,
            user.id,
            activityType,
            details || {},
            ipAddress
          );

          // Create notification
          await createSecurityNotification(
            supabase,
            user.id,
            'suspicious_activity',
            `Suspicious ${activityType} activity detected`,
            'high'
          );
        }

        return new Response(
          JSON.stringify({ 
            success: true, 
            suspicious: isSuspicious,
            message: isSuspicious ? 'Activity logged and flagged as suspicious' : 'Activity logged'
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'check_suspicious': {
        const alerts = await getSuspiciousAlerts(supabase, user.id);
        const riskScore = calculateRiskScore(alerts);

        return new Response(
          JSON.stringify({ 
            success: true, 
            alerts,
            riskScore,
            riskLevel: getRiskLevel(riskScore)
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'get_alerts': {
        const { data: alerts, error } = await supabase
          .from('suspicious_activities')
          .select('*')
          .eq('user_id', user.id)
          .eq('resolved', false)
          .order('created_at', { ascending: false })
          .limit(10);

        if (error) throw error;

        return new Response(
          JSON.stringify({ success: true, alerts: alerts || [] }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'resolve_alert': {
        if (!alertId) {
          throw new Error('Missing alert ID');
        }

        const { error } = await supabase
          .from('suspicious_activities')
          .update({ 
            resolved: true, 
            resolved_at: new Date().toISOString() 
          })
          .eq('id', alertId)
          .eq('user_id', user.id);

        if (error) throw error;

        return new Response(
          JSON.stringify({ success: true, message: 'Alert resolved' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        throw new Error('Invalid action');
    }
  } catch (error: any) {
    console.error('[SECURITY] Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
};

async function logActivity(
  supabase: any,
  userId: string,
  activityType: string,
  details: Record<string, any>,
  ipAddress: string
) {
  const { error } = await supabase
    .from('analytics')
    .insert({
      user_id: userId,
      event_name: activityType,
      event_data: details,
      ip_address: ipAddress,
      created_at: new Date().toISOString()
    });

  if (error) {
    console.error('[SECURITY] Failed to log activity:', error);
  }
}

async function checkSuspiciousActivity(
  supabase: any,
  userId: string,
  activityType: string,
  ipAddress: string
): Promise<boolean> {
  // Find matching pattern
  const pattern = SUSPICIOUS_PATTERNS.find(p => activityType.includes(p.type));
  if (!pattern) return false;

  // Check activity frequency in time window
  const windowStart = new Date(Date.now() - pattern.timeWindow * 60 * 1000);

  const { data: recentActivities, error } = await supabase
    .from('analytics')
    .select('id')
    .eq('user_id', userId)
    .ilike('event_name', `%${pattern.type}%`)
    .gte('created_at', windowStart.toISOString());

  if (error) {
    console.error('[SECURITY] Error checking suspicious activity:', error);
    return false;
  }

  const activityCount = (recentActivities?.length || 0) + 1; // +1 for current activity
  return activityCount >= pattern.threshold;
}

async function createSuspiciousAlert(
  supabase: any,
  userId: string,
  activityType: string,
  details: Record<string, any>,
  ipAddress: string
) {
  const severity = determineSeverity(activityType);

  const { error } = await supabase
    .from('suspicious_activities')
    .insert({
      user_id: userId,
      activity_type: activityType,
      severity,
      details,
      ip_address: ipAddress,
      resolved: false
    });

  if (error) {
    console.error('[SECURITY] Failed to create alert:', error);
  }
}

async function createSecurityNotification(
  supabase: any,
  userId: string,
  type: string,
  message: string,
  priority: string
) {
  const { error } = await supabase
    .from('notifications')
    .insert({
      user_id: userId,
      notification_type: 'security_alert',
      title: 'Security Alert',
      message,
      is_important: priority === 'high',
      metadata: { type, priority }
    });

  if (error) {
    console.error('[SECURITY] Failed to create notification:', error);
  }
}

async function getSuspiciousAlerts(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from('suspicious_activities')
    .select('*')
    .eq('user_id', userId)
    .eq('resolved', false)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[SECURITY] Error fetching alerts:', error);
    return [];
  }

  return data || [];
}

function calculateRiskScore(alerts: any[]): number {
  if (alerts.length === 0) return 0;

  const severityWeights = { low: 1, medium: 3, high: 5, critical: 10 };
  const totalScore = alerts.reduce((sum, alert) => {
    const weight = severityWeights[alert.severity as keyof typeof severityWeights] || 1;
    return sum + weight;
  }, 0);

  // Normalize to 0-100 scale
  return Math.min(100, totalScore * 5);
}

function getRiskLevel(score: number): string {
  if (score >= 80) return 'critical';
  if (score >= 60) return 'high';
  if (score >= 40) return 'medium';
  if (score >= 20) return 'low';
  return 'minimal';
}

function determineSeverity(activityType: string): string {
  if (activityType.includes('failed_login')) return 'high';
  if (activityType.includes('large_transaction')) return 'high';
  if (activityType.includes('unusual_location')) return 'medium';
  if (activityType.includes('multiple_devices')) return 'medium';
  if (activityType.includes('rapid_transactions')) return 'high';
  return 'low';
}

serve(handler);
