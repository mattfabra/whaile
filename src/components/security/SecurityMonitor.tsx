import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useSecurityMonitor } from "@/hooks/useSecurityMonitor";
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  Activity,
  XCircle
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const SecurityMonitor = () => {
  const { riskScore, riskLevel, alerts, isMonitoring, resolveAlert } = useSecurityMonitor();

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'critical':
        return 'bg-red-500';
      case 'high':
        return 'bg-orange-500';
      case 'medium':
        return 'bg-yellow-500';
      case 'low':
        return 'bg-blue-500';
      default:
        return 'bg-green-500';
    }
  };

  const getSeverityBadge = (severity: string) => {
    const colors = {
      critical: 'bg-red-500',
      high: 'bg-orange-500',
      medium: 'bg-yellow-500',
      low: 'bg-blue-500'
    };
    
    return (
      <Badge className={colors[severity as keyof typeof colors] || 'bg-gray-500'}>
        {severity.toUpperCase()}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Risk Score Dashboard */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-primary" />
            <div>
              <h3 className="text-lg font-semibold">Security Status</h3>
              <p className="text-sm text-muted-foreground">
                {isMonitoring ? (
                  <span className="flex items-center gap-2">
                    <Activity className="h-4 w-4 animate-pulse text-green-500" />
                    Real-time monitoring active
                  </span>
                ) : (
                  'Monitoring inactive'
                )}
              </p>
            </div>
          </div>
          <Badge className={getRiskColor(riskLevel)}>
            {riskLevel.toUpperCase()}
          </Badge>
        </div>

        {/* Risk Score Visualization */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Risk Score</span>
            <span className="font-semibold">{riskScore}/100</span>
          </div>
          <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
            <div
              className={`h-full ${getRiskColor(riskLevel)} transition-all duration-500`}
              style={{ width: `${riskScore}%` }}
            />
          </div>
        </div>

        {riskScore === 0 && (
          <Alert className="mt-6 border-green-500 bg-green-500/10">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <AlertTitle>All Clear</AlertTitle>
            <AlertDescription>
              No suspicious activities detected. Your account is secure.
            </AlertDescription>
          </Alert>
        )}
      </Card>

      {/* Active Alerts */}
      {alerts.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <AlertTriangle className="h-6 w-6 text-orange-500" />
            <div>
              <h3 className="text-lg font-semibold">Active Security Alerts</h3>
              <p className="text-sm text-muted-foreground">
                {alerts.length} unresolved {alerts.length === 1 ? 'alert' : 'alerts'}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {alerts.map((alert) => (
              <Alert key={alert.id} className="relative">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      {getSeverityBadge(alert.severity)}
                      <span className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <AlertTitle className="mb-2">
                      {alert.activity_type.replace(/_/g, ' ').toUpperCase()}
                    </AlertTitle>
                    <AlertDescription>
                      {alert.details.message || 'Suspicious activity detected'}
                      {alert.ip_address && (
                        <span className="block text-xs mt-1 text-muted-foreground">
                          IP: {alert.ip_address}
                        </span>
                      )}
                    </AlertDescription>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => resolveAlert(alert.id)}
                  >
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              </Alert>
            ))}
          </div>
        </Card>
      )}

      {/* Security Tips */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Security Best Practices</h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
            Enable two-factor authentication for enhanced security
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
            Complete KYC verification to increase transaction limits
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
            Use trusted devices and secure networks
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
            Review your security sessions regularly
          </li>
        </ul>
      </Card>
    </div>
  );
};
