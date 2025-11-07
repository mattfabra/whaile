# Phase 18 - Advanced Monitoring Dashboard

## 📊 Overview

The Advanced Monitoring Dashboard is a comprehensive real-time monitoring system that provides deep insights into system health, performance, uptime, errors, and user activity. It integrates seamlessly with the existing FASE AUDIT system to provide a complete view of your application's security and operational status.

## ✨ Implemented Features

### 1. Real-time System Health Monitoring

Track critical system metrics in real-time:
- **Database Health**: Connection status and latency monitoring
- **Memory Usage**: Heap memory utilization tracking
- **API Status**: Overall API health and response times
- **Visual Indicators**: Color-coded status badges and metrics

### 2. Performance Metrics

Comprehensive performance tracking:
- **API Response Times**: Minute-by-minute tracking of API latency
- **Historical Data**: Last hour of performance data
- **Average Calculations**: Automatic computation of average response times
- **Visual Charts**: Line charts showing performance trends

### 3. Uptime Tracking

Monitor system availability:
- **7-Day Uptime**: Rolling 7-day uptime percentage
- **Uptime SLA**: Visual representation of uptime goals
- **Incident Tracking**: Count of downtime incidents
- **Success Metrics**: Total checks vs successful checks

### 4. Error Monitoring

Track and analyze errors:
- **24-Hour Error Rate**: Real-time error tracking
- **Error Trends**: Area chart visualization of error patterns
- **Total Error Count**: Cumulative error statistics
- **Time-based Analysis**: Hourly error rate monitoring

### 5. User Analytics

Real-time user activity monitoring:
- **Active Users**: 5-minute rolling window of active users
- **Activity Trends**: Bar chart of user activity over 24 hours
- **Current Sessions**: Real-time count of active users
- **Historical Data**: User engagement patterns

### 6. Intelligent Alerts System

Automated alert generation for:
- **Critical Conditions**: Database failures, high memory usage (>90%)
- **Warning Conditions**: Elevated latency (>1000ms), high memory (>75%)
- **Error Alerts**: High error rates (>10 errors/15min)
- **Alert Management**: Resolve alerts with timestamp and user tracking

### 7. Integration with FASE AUDIT

Seamless integration:
- **Direct Navigation**: Link from Monitoring Dashboard to Security Audit
- **Complementary Data**: Security + Performance + Health monitoring
- **Unified View**: Complete application health overview
- **Cross-referencing**: Connect security events with performance metrics

## 🗂️ File Structure

```
src/
├── components/
│   └── monitoring/
│       ├── SystemHealthCard.tsx       # Real-time system health display
│       ├── PerformanceChart.tsx       # Performance metrics visualization
│       ├── AlertsList.tsx             # Active alerts management
│       ├── UptimeTracker.tsx          # Uptime percentage display
│       ├── ErrorMonitor.tsx           # Error rate tracking
│       └── UserActivityChart.tsx      # User activity analytics
├── hooks/
│   └── useMonitoringData.ts          # Custom hooks for monitoring data
├── pages/
│   └── MonitoringDashboard.tsx        # Main dashboard page
└── supabase/
    └── functions/
        └── collect-system-metrics/    # Edge function for metrics collection
            └── index.ts

Database Tables:
- monitoring_metrics                   # Stores all system metrics
- monitoring_alerts                    # Stores system alerts
```

## 📊 Database Schema

### monitoring_metrics Table

```sql
CREATE TABLE monitoring_metrics (
  id UUID PRIMARY KEY,
  metric_type TEXT CHECK (metric_type IN ('system_health', 'performance', 'uptime', 'error', 'user_activity')),
  metric_name TEXT NOT NULL,
  metric_value NUMERIC NOT NULL,
  metadata JSONB DEFAULT '{}',
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

### monitoring_alerts Table

```sql
CREATE TABLE monitoring_alerts (
  id UUID PRIMARY KEY,
  alert_type TEXT CHECK (alert_type IN ('critical', 'warning', 'info')),
  alert_category TEXT CHECK (alert_category IN ('system', 'performance', 'error', 'security', 'uptime')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
);
```

## 🚀 Usage

### Accessing the Dashboard

Navigate to `/monitoring` in your application:

```typescript
import { Link } from 'react-router-dom';

<Link to="/monitoring">Monitoring Dashboard</Link>
```

### Collecting Metrics Manually

Use the "Collect Metrics" button in the dashboard:

```typescript
import { collectSystemMetrics } from '@/hooks/useMonitoringData';

const handleCollect = async () => {
  await collectSystemMetrics();
};
```

### Using Monitoring Hooks

```typescript
import { 
  useSystemHealth, 
  usePerformanceMetrics,
  useMonitoringAlerts 
} from '@/hooks/useMonitoringData';

function MyComponent() {
  const { data: health } = useSystemHealth();
  const { data: performance } = usePerformanceMetrics();
  const { data: alerts } = useMonitoringAlerts();
  
  // Use the data in your component
}
```

### Resolving Alerts

```typescript
import { resolveAlert } from '@/hooks/useMonitoringData';

const handleResolve = async (alertId: string) => {
  await resolveAlert(alertId);
};
```

## 🔄 Automatic Metric Collection

The system includes an edge function that can be called periodically to collect metrics:

```typescript
// Call via Supabase Functions
const { data, error } = await supabase.functions.invoke('collect-system-metrics');
```

### Setting Up Automated Collection

To automate metric collection, you can set up a cron job using pg_cron:

```sql
-- Collect metrics every minute
SELECT cron.schedule(
  'collect-system-metrics',
  '* * * * *',
  $$
  SELECT net.http_post(
    url:='https://your-project.supabase.co/functions/v1/collect-system-metrics',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer YOUR_ANON_KEY"}'::jsonb
  );
  $$
);
```

## 📈 Metrics Collected

### System Health Metrics
- `database_status`: Database connection status (0/1)
- `database_latency`: Database query response time (ms)
- `memory_usage`: Heap memory usage percentage

### Performance Metrics
- `api_response_time`: API endpoint response times (ms)

### Uptime Metrics
- `system_uptime`: System availability check (0/1)

### Error Metrics
- `error_count_15min`: Number of errors in last 15 minutes

### User Activity Metrics
- `active_users_5min`: Active users in last 5 minutes

## 🎨 Dashboard Features

### Real-time Updates
- System Health: Updates every 30 seconds
- Performance: Updates every 60 seconds
- Alerts: Updates every 30 seconds
- Uptime: Updates every 5 minutes

### Color Coding
- **Green**: Healthy/Good (DB latency <200ms, Memory <60%)
- **Yellow**: Warning (DB latency 200-500ms, Memory 60-80%)
- **Red**: Critical (DB latency >500ms, Memory >80%)

### Alert Priorities
- **Critical**: Immediate attention required (red)
- **Warning**: Should be investigated (yellow)
- **Info**: Informational only (blue)

## 🔗 Integration with FASE AUDIT

The monitoring dashboard complements the security audit system:

1. **Navigation**: Direct link to Security Audit from Monitoring Dashboard
2. **Complementary Views**: 
   - Security Audit: Vulnerabilities, compliance, security scores
   - Monitoring: Performance, uptime, errors, user activity
3. **Holistic Monitoring**: Combined view of security + operational health

## 🎯 Key Metrics and Thresholds

### Alert Thresholds
- Database Latency: >1000ms = Warning
- Memory Usage: >75% = Warning, >90% = Critical
- Error Rate: >10 errors/15min = Warning
- Database Connection: Failed = Critical

### Data Retention
- Metrics: 30 days (automated cleanup)
- Alerts: Indefinite (manual resolution)

## 🛠️ Customization

### Adding New Metrics

1. Modify the edge function to collect additional metrics:

```typescript
metrics.push({
  metric_type: 'performance',
  metric_name: 'my_custom_metric',
  metric_value: myValue,
  metadata: { custom: 'data' }
});
```

2. Create a new component to display the metric:

```typescript
export const MyCustomMetric = () => {
  const { data } = useMonitoringMetrics();
  // Filter and display your metric
};
```

### Customizing Alert Conditions

Edit the edge function's alert logic:

```typescript
if (myCustomCondition) {
  alerts.push({
    alert_type: 'warning',
    alert_category: 'custom',
    title: 'Custom Alert',
    message: 'Custom condition met',
    metadata: { /* custom data */ }
  });
}
```

## 📊 Performance Considerations

- Metrics are stored for 30 days (configurable)
- Queries use indexes for optimal performance
- Real-time updates use React Query with smart caching
- Edge function designed for quick execution (<1s)

## 🔒 Security

- All endpoints require authentication
- RLS policies enforce data access control
- Service role used only for metric collection
- Sensitive data excluded from metrics

## 📱 Responsive Design

The dashboard is fully responsive:
- Mobile: Single column layout
- Tablet: 2-column layout
- Desktop: 3-column grid layout

## 🎓 Best Practices

1. **Monitor Regularly**: Check dashboard daily for critical alerts
2. **Resolve Alerts**: Address and resolve alerts promptly
3. **Track Trends**: Watch for patterns in performance and errors
4. **Set Baselines**: Establish normal operating ranges
5. **Automate Collection**: Set up cron jobs for continuous monitoring

## 📚 Related Documentation

- [FASE AUDIT System](./PHASE_AUDIT_README.md)
- [Performance Optimization](./PERFORMANCE_SUMMARY.md)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)
- [React Query Documentation](https://tanstack.com/query/latest)

## 🔗 Quick Links

- **Dashboard**: `/monitoring`
- **Security Audit**: `/security-audit`
- **Edge Function**: `supabase/functions/collect-system-metrics`

## 📝 Notes

- First-time setup: Click "Collect Metrics" to populate initial data
- Historical data builds up over time
- Some metrics may show "No data available" initially
- Alerts are generated automatically based on thresholds

## 🚀 Future Enhancements

Potential improvements:
- Custom metric dashboards
- Exportable reports (PDF/CSV)
- Metric comparison tools
- Advanced alerting (email/SMS)
- Machine learning anomaly detection
- Custom time ranges for charts
- Metric correlation analysis
- Integration with external monitoring tools
