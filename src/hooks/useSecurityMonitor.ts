import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface SecurityAlert {
  id: string;
  activity_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  details: Record<string, any>;
  ip_address: string;
  created_at: string;
  resolved: boolean;
}

interface SecurityStatus {
  riskScore: number;
  riskLevel: string;
  alerts: SecurityAlert[];
  isMonitoring: boolean;
}

export const useSecurityMonitor = () => {
  const { user } = useAuth();
  const [status, setStatus] = useState<SecurityStatus>({
    riskScore: 0,
    riskLevel: 'minimal',
    alerts: [],
    isMonitoring: false
  });

  const logActivity = async (activityType: string, details?: Record<string, any>) => {
    if (!user) return;

    try {
      const { data, error } = await supabase.functions.invoke('security-monitor', {
        body: {
          action: 'log_activity',
          activityType,
          details
        }
      });

      if (error) throw error;

      // If activity was flagged as suspicious, refresh alerts
      if (data.suspicious) {
        await checkSecurity();
      }

      return data;
    } catch (error) {
      console.error('Error logging activity:', error);
    }
  };

  const checkSecurity = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase.functions.invoke('security-monitor', {
        body: { action: 'check_suspicious' }
      });

      if (error) throw error;

      if (data.success) {
        setStatus(prev => ({
          ...prev,
          riskScore: data.riskScore,
          riskLevel: data.riskLevel,
          alerts: data.alerts
        }));
      }
    } catch (error) {
      console.error('Error checking security:', error);
    }
  };

  const resolveAlert = async (alertId: string) => {
    if (!user) return;

    try {
      const { data, error } = await supabase.functions.invoke('security-monitor', {
        body: {
          action: 'resolve_alert',
          alertId
        }
      });

      if (error) throw error;

      if (data.success) {
        // Refresh alerts
        await checkSecurity();
      }
    } catch (error) {
      console.error('Error resolving alert:', error);
    }
  };

  // Monitor suspicious activities in real-time
  useEffect(() => {
    if (!user) return;

    setStatus(prev => ({ ...prev, isMonitoring: true }));

    // Initial check
    checkSecurity();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('security-monitor')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'suspicious_activities',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          console.log('[SECURITY] New suspicious activity detected');
          checkSecurity();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      setStatus(prev => ({ ...prev, isMonitoring: false }));
    };
  }, [user]);

  return {
    ...status,
    logActivity,
    checkSecurity,
    resolveAlert
  };
};
