import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { usePerformanceMetrics } from '@/hooks/useMonitoringData';
import { format } from 'date-fns';

export const PerformanceChart = () => {
  const { data: metrics, isLoading } = usePerformanceMetrics();

  if (isLoading) {
    return (
      <Card className="col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Performance Metrics (Last Hour)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center">
            <div className="animate-pulse">Loading chart...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const chartData = metrics?.map(metric => ({
    time: format(new Date(metric.timestamp), 'HH:mm'),
    value: Math.round(metric.metric_value),
    name: metric.metric_name,
  })) || [];

  // Group by metric name
  const groupedData = chartData.reduce((acc: any, item) => {
    const existing = acc.find((d: any) => d.time === item.time);
    if (existing) {
      existing[item.name] = item.value;
    } else {
      acc.push({ time: item.time, [item.name]: item.value });
    }
    return acc;
  }, []);

  const avgResponseTime = metrics?.length 
    ? Math.round(metrics.reduce((sum, m) => sum + m.metric_value, 0) / metrics.length)
    : 0;

  return (
    <Card className="col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Performance Metrics (Last Hour)
          </span>
          <span className="text-sm font-normal text-muted-foreground">
            Avg: {avgResponseTime}ms
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {groupedData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground">
            No performance data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={groupedData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="time" 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                label={{ value: 'Response Time (ms)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px',
                }}
              />
              <Line 
                type="monotone" 
                dataKey="api_response_time" 
                stroke="hsl(var(--primary))" 
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};
