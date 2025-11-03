import { useEffect, useState } from 'react';
import { useWebVitals } from '@/hooks/useWebVitals';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity } from 'lucide-react';

interface Metric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
}

/**
 * Performance Monitor - Development only component
 * Shows Web Vitals metrics in real-time
 */
export const PerformanceMonitor = () => {
  const [metrics, setMetrics] = useState<Metric[]>([]);

  useWebVitals((metric) => {
    setMetrics((prev) => {
      const existing = prev.findIndex((m) => m.name === metric.name);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = metric;
        return updated;
      }
      return [...prev, metric];
    });
  });

  // Only show in development
  if (import.meta.env.PROD) {
    return null;
  }

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'good':
        return 'default';
      case 'needs-improvement':
        return 'secondary';
      case 'poor':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  const formatValue = (name: string, value: number) => {
    if (name === 'CLS') {
      return value.toFixed(3);
    }
    return `${Math.round(value)}ms`;
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-xs">
      <Card className="shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Performance Metrics
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {metrics.length === 0 ? (
            <p className="text-xs text-muted-foreground">Collecting metrics...</p>
          ) : (
            metrics.map((metric) => (
              <div
                key={metric.name}
                className="flex items-center justify-between text-xs"
              >
                <span className="font-medium">{metric.name}</span>
                <div className="flex items-center gap-2">
                  <span>{formatValue(metric.name, metric.value)}</span>
                  <Badge variant={getRatingColor(metric.rating)} className="text-xs">
                    {metric.rating}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
};
