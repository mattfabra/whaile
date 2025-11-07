import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity } from 'lucide-react';
import { useUptimeMetrics } from '@/hooks/useMonitoringData';

export const UptimeTracker = () => {
  const { data: uptime, isLoading } = useUptimeMetrics();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Uptime (7 Days)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse">
            <div className="h-16 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const uptimePercentage = uptime?.uptimePercentage || 100;
  const getUptimeColor = (percentage: number) => {
    if (percentage >= 99.9) return 'text-green-600';
    if (percentage >= 99) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="w-5 h-5" />
          Uptime (7 Days)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="text-center">
            <div className={`text-4xl font-bold ${getUptimeColor(uptimePercentage)}`}>
              {uptimePercentage.toFixed(3)}%
            </div>
            <p className="text-sm text-muted-foreground mt-1">System Uptime</p>
          </div>
          
          <div className="grid grid-cols-2 gap-4 pt-4 border-t">
            <div className="text-center">
              <p className="text-2xl font-semibold">{uptime?.totalChecks || 0}</p>
              <p className="text-xs text-muted-foreground">Total Checks</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-semibold text-green-600">{uptime?.successfulChecks || 0}</p>
              <p className="text-xs text-muted-foreground">Successful</p>
            </div>
          </div>

          {/* Visual uptime bar */}
          <div className="space-y-2">
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-green-600 transition-all"
                style={{ width: `${uptimePercentage}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground text-center">
              {uptime?.totalChecks ? `${uptime.totalChecks - uptime.successfulChecks} downtime incidents` : 'No incidents'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
