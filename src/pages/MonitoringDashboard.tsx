import { Button } from '@/components/ui/button';
import { SystemHealthCard } from '@/components/monitoring/SystemHealthCard';
import { PerformanceChart } from '@/components/monitoring/PerformanceChart';
import { AlertsList } from '@/components/monitoring/AlertsList';
import { UptimeTracker } from '@/components/monitoring/UptimeTracker';
import { ErrorMonitor } from '@/components/monitoring/ErrorMonitor';
import { UserActivityChart } from '@/components/monitoring/UserActivityChart';
import { collectSystemMetrics } from '@/hooks/useMonitoringData';
import { Activity, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';

const MonitoringDashboard = () => {
  const [isCollecting, setIsCollecting] = useState(false);
  const queryClient = useQueryClient();

  const handleCollectMetrics = async () => {
    setIsCollecting(true);
    try {
      await collectSystemMetrics();
      await queryClient.invalidateQueries();
      toast.success('System metrics collected successfully');
    } catch (error) {
      toast.error('Failed to collect metrics');
      console.error('Error collecting metrics:', error);
    } finally {
      setIsCollecting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <Activity className="w-8 h-8 text-primary" />
              <div>
                <h1 className="text-3xl font-bold">Advanced Monitoring Dashboard</h1>
                <p className="text-muted-foreground">Real-time system health and performance monitoring</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" asChild>
                <Link to="/security-audit">Security Audit</Link>
              </Button>
              <Button 
                onClick={handleCollectMetrics}
                disabled={isCollecting}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isCollecting ? 'animate-spin' : ''}`} />
                Collect Metrics
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* System Health */}
          <SystemHealthCard />

          {/* Uptime Tracker */}
          <UptimeTracker />

          {/* Alerts */}
          <div className="lg:row-span-2">
            <AlertsList />
          </div>

          {/* Performance Chart */}
          <PerformanceChart />

          {/* Error Monitor */}
          <ErrorMonitor />

          {/* User Activity */}
          <UserActivityChart />
        </div>

        <div className="mt-6 p-4 border rounded-lg bg-muted/50">
          <h3 className="font-semibold mb-2">About This Dashboard</h3>
          <p className="text-sm text-muted-foreground mb-4">
            This advanced monitoring dashboard provides real-time insights into your system's health, performance, and user activity. 
            Metrics are automatically collected and alerts are generated for critical conditions.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <h4 className="font-medium mb-1">System Health</h4>
              <p className="text-muted-foreground">Monitor database connectivity, latency, and memory usage</p>
            </div>
            <div>
              <h4 className="font-medium mb-1">Performance</h4>
              <p className="text-muted-foreground">Track API response times and identify bottlenecks</p>
            </div>
            <div>
              <h4 className="font-medium mb-1">User Activity</h4>
              <p className="text-muted-foreground">Real-time user engagement and activity monitoring</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MonitoringDashboard;
