import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { subHours, subDays } from 'date-fns';

export interface MonitoringMetric {
  id: string;
  metric_type: 'system_health' | 'performance' | 'uptime' | 'error' | 'user_activity';
  metric_name: string;
  metric_value: number;
  metadata: Record<string, any>;
  timestamp: string;
}

export interface MonitoringAlert {
  id: string;
  alert_type: 'critical' | 'warning' | 'info';
  alert_category: 'system' | 'performance' | 'error' | 'security' | 'uptime';
  title: string;
  message: string;
  metadata: Record<string, any>;
  resolved: boolean;
  resolved_at: string | null;
  created_at: string;
}

export function useMonitoringMetrics(hours: number = 24) {
  return useQuery({
    queryKey: ['monitoring-metrics', hours],
    queryFn: async () => {
      const startTime = subHours(new Date(), hours).toISOString();
      
      const { data, error } = await supabase
        .from('monitoring_metrics')
        .select('*')
        .gte('timestamp', startTime)
        .order('timestamp', { ascending: true });

      if (error) throw error;
      return data as unknown as MonitoringMetric[];
    },
    refetchInterval: 60000, // Refetch every minute
  });
}

export function useMonitoringAlerts(includeResolved: boolean = false) {
  return useQuery({
    queryKey: ['monitoring-alerts', includeResolved],
    queryFn: async () => {
      let query = supabase
        .from('monitoring_alerts')
        .select('*')
        .order('created_at', { ascending: false });

      if (!includeResolved) {
        query = query.eq('resolved', false);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as unknown as MonitoringAlert[];
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}

export function useSystemHealth() {
  return useQuery({
    queryKey: ['system-health'],
    queryFn: async () => {
      const fiveMinutesAgo = subHours(new Date(), 0.083).toISOString(); // ~5 minutes
      
      const { data, error } = await supabase
        .from('monitoring_metrics')
        .select('*')
        .eq('metric_type', 'system_health')
        .gte('timestamp', fiveMinutesAgo)
        .order('timestamp', { ascending: false });

      if (error) throw error;

      // Get latest value for each metric
      const latestMetrics = new Map<string, MonitoringMetric>();
      (data as unknown as MonitoringMetric[]).forEach((metric) => {
        if (!latestMetrics.has(metric.metric_name)) {
          latestMetrics.set(metric.metric_name, metric);
        }
      });

      return {
        database: latestMetrics.get('database_status')?.metric_value === 1,
        databaseLatency: latestMetrics.get('database_latency')?.metric_value || 0,
        memoryUsage: latestMetrics.get('memory_usage')?.metric_value || 0,
        lastUpdate: data[0]?.timestamp || new Date().toISOString(),
      };
    },
    refetchInterval: 30000,
  });
}

export function usePerformanceMetrics() {
  return useQuery({
    queryKey: ['performance-metrics'],
    queryFn: async () => {
      const oneHourAgo = subHours(new Date(), 1).toISOString();
      
      const { data, error } = await supabase
        .from('monitoring_metrics')
        .select('*')
        .eq('metric_type', 'performance')
        .gte('timestamp', oneHourAgo)
        .order('timestamp', { ascending: true });

      if (error) throw error;

      return data as unknown as MonitoringMetric[];
    },
    refetchInterval: 60000,
  });
}

export function useUptimeMetrics() {
  return useQuery({
    queryKey: ['uptime-metrics'],
    queryFn: async () => {
      const sevenDaysAgo = subDays(new Date(), 7).toISOString();
      
      const { data, error } = await supabase
        .from('monitoring_metrics')
        .select('*')
        .eq('metric_type', 'uptime')
        .gte('timestamp', sevenDaysAgo)
        .order('timestamp', { ascending: true });

      if (error) throw error;

      const metrics = data as unknown as MonitoringMetric[];
      // Calculate uptime percentage
      const totalChecks = metrics.length;
      const successfulChecks = metrics.filter((m) => m.metric_value === 1).length;
      const uptimePercentage = totalChecks > 0 ? (successfulChecks / totalChecks) * 100 : 100;

      return {
        uptimePercentage,
        totalChecks,
        successfulChecks,
        data: metrics,
      };
    },
    refetchInterval: 300000, // Refetch every 5 minutes
  });
}

export function useErrorMetrics() {
  return useQuery({
    queryKey: ['error-metrics'],
    queryFn: async () => {
      const twentyFourHoursAgo = subHours(new Date(), 24).toISOString();
      
      const { data, error } = await supabase
        .from('monitoring_metrics')
        .select('*')
        .eq('metric_type', 'error')
        .gte('timestamp', twentyFourHoursAgo)
        .order('timestamp', { ascending: true });

      if (error) throw error;

      return data as unknown as MonitoringMetric[];
    },
    refetchInterval: 60000,
  });
}

export function useUserActivityMetrics() {
  return useQuery({
    queryKey: ['user-activity-metrics'],
    queryFn: async () => {
      const twentyFourHoursAgo = subHours(new Date(), 24).toISOString();
      
      const { data, error } = await supabase
        .from('monitoring_metrics')
        .select('*')
        .eq('metric_type', 'user_activity')
        .gte('timestamp', twentyFourHoursAgo)
        .order('timestamp', { ascending: true });

      if (error) throw error;

      return data as unknown as MonitoringMetric[];
    },
    refetchInterval: 60000,
  });
}

export async function resolveAlert(alertId: string) {
  const { data: { user } } = await supabase.auth.getUser();
  
  const { error } = await supabase
    .from('monitoring_alerts')
    .update({
      resolved: true,
      resolved_at: new Date().toISOString(),
      resolved_by: user?.id,
    })
    .eq('id', alertId);

  if (error) throw error;
}

export async function collectSystemMetrics() {
  const { data, error } = await supabase.functions.invoke('collect-system-metrics');
  
  if (error) throw error;
  return data;
}
