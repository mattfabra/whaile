import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Database, Cpu, CheckCircle2, AlertCircle } from 'lucide-react';
import { useSystemHealth } from '@/hooks/useMonitoringData';

export const SystemHealthCard = () => {
  const { data: health, isLoading } = useSystemHealth();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            System Health
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-12 bg-muted rounded" />
            <div className="h-12 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const getStatusBadge = (isHealthy: boolean) => (
    <Badge variant={isHealthy ? 'default' : 'destructive'}>
      {isHealthy ? (
        <><CheckCircle2 className="w-3 h-3 mr-1" /> Operational</>
      ) : (
        <><AlertCircle className="w-3 h-3 mr-1" /> Down</>
      )}
    </Badge>
  );

  const getLatencyColor = (latency: number) => {
    if (latency < 200) return 'text-green-600';
    if (latency < 500) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getMemoryColor = (usage: number) => {
    if (usage < 60) return 'text-green-600';
    if (usage < 80) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="w-5 h-5" />
          System Health
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-muted-foreground" />
            <div>
              <p className="font-medium">Database</p>
              <p className={`text-sm ${getLatencyColor(health?.databaseLatency || 0)}`}>
                {Math.round(health?.databaseLatency || 0)}ms latency
              </p>
            </div>
          </div>
          {getStatusBadge(health?.database || false)}
        </div>

        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="flex items-center gap-3">
            <Cpu className="w-5 h-5 text-muted-foreground" />
            <div>
              <p className="font-medium">Memory Usage</p>
              <p className={`text-sm ${getMemoryColor(health?.memoryUsage || 0)}`}>
                {health?.memoryUsage || 0}% used
              </p>
            </div>
          </div>
          {getStatusBadge((health?.memoryUsage || 0) < 90)}
        </div>

        <div className="pt-2 border-t">
          <p className="text-xs text-muted-foreground">
            Last updated: {health?.lastUpdate ? new Date(health.lastUpdate).toLocaleTimeString() : 'Never'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
