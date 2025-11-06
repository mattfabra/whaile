import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Shield, AlertTriangle, CheckCircle, XCircle, RefreshCw, FileText, Clock } from 'lucide-react';
import { securityScanner, SecurityScanResult, SecurityVulnerability } from '@/services/security/securityScanner';
import { complianceMonitor, ComplianceReport } from '@/services/security/complianceMonitor';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export const SecurityAuditDashboard = () => {
  const { user } = useAuth();
  const [scanResult, setScanResult] = useState<SecurityScanResult | null>(null);
  const [complianceReport, setComplianceReport] = useState<ComplianceReport | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanHistory, setScanHistory] = useState<SecurityScanResult[]>([]);

  useEffect(() => {
    if (user) {
      loadLatestScans();
    }
  }, [user]);

  const loadLatestScans = async () => {
    if (!user) return;
    const history = await securityScanner.getScanHistory(user.id, 5);
    setScanHistory(history);
    if (history.length > 0) {
      setScanResult(history[0]);
    }
  };

  const runSecurityScan = async () => {
    if (!user) {
      toast.error('Please log in to run security scan');
      return;
    }

    setIsScanning(true);
    try {
      const result = await securityScanner.runFullScan(user.id);
      setScanResult(result);
      await loadLatestScans();
      toast.success('Security scan completed');
    } catch (error) {
      console.error('Error running security scan:', error);
      toast.error('Failed to complete security scan');
    } finally {
      setIsScanning(false);
    }
  };

  const runComplianceCheck = async () => {
    if (!user) {
      toast.error('Please log in to run compliance check');
      return;
    }

    setIsScanning(true);
    try {
      const report = await complianceMonitor.runComplianceCheck(user.id);
      setComplianceReport(report);
      toast.success('Compliance check completed');
    } catch (error) {
      console.error('Error running compliance check:', error);
      toast.error('Failed to complete compliance check');
    } finally {
      setIsScanning(false);
    }
  };

  const getLevelColor = (level: SecurityVulnerability['level']) => {
    switch (level) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      case 'info': return 'outline';
      default: return 'default';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Security Audit</h1>
          <p className="text-muted-foreground mt-1">
            Comprehensive security scanning and compliance monitoring
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={runSecurityScan} disabled={isScanning}>
            {isScanning ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Scanning...
              </>
            ) : (
              <>
                <Shield className="h-4 w-4 mr-2" />
                Run Security Scan
              </>
            )}
          </Button>
          <Button onClick={runComplianceCheck} disabled={isScanning} variant="outline">
            <FileText className="h-4 w-4 mr-2" />
            Compliance Check
          </Button>
        </div>
      </div>

      {/* Security Score Overview */}
      {scanResult && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Security Score</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${getScoreColor(scanResult.score)}`}>
                {scanResult.score}/100
              </div>
              <Progress value={scanResult.score} className="mt-2" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Vulnerabilities</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{scanResult.summary.total}</div>
              <div className="text-xs text-muted-foreground mt-2 flex gap-2">
                <span className="text-red-600">{scanResult.summary.critical} Critical</span>
                <span className="text-orange-600">{scanResult.summary.high} High</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Last Scan</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Math.round(scanResult.duration_ms / 1000)}s
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {scanResult.completed_at.toLocaleString()}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content Tabs */}
      <Tabs defaultValue="vulnerabilities" className="space-y-4">
        <TabsList>
          <TabsTrigger value="vulnerabilities">Vulnerabilities</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
          <TabsTrigger value="history">Scan History</TabsTrigger>
        </TabsList>

        {/* Vulnerabilities Tab */}
        <TabsContent value="vulnerabilities" className="space-y-4">
          {scanResult?.vulnerabilities.length === 0 ? (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>No Vulnerabilities Found</AlertTitle>
              <AlertDescription>
                Your system passed all security checks. Keep monitoring regularly.
              </AlertDescription>
            </Alert>
          ) : (
            scanResult?.vulnerabilities.map((vuln) => (
              <Card key={vuln.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-lg">{vuln.title}</CardTitle>
                        <Badge variant={getLevelColor(vuln.level)}>
                          {vuln.level.toUpperCase()}
                        </Badge>
                        <Badge variant="outline">{vuln.type}</Badge>
                      </div>
                      <CardDescription>{vuln.description}</CardDescription>
                    </div>
                    {vuln.status === 'resolved' ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600" />
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">Impact</h4>
                    <p className="text-sm text-muted-foreground">{vuln.impact}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Recommendation</h4>
                    <p className="text-sm text-muted-foreground">{vuln.recommendation}</p>
                  </div>
                  {vuln.affected_resources.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2">Affected Resources</h4>
                      <div className="flex flex-wrap gap-2">
                        {vuln.affected_resources.map((resource, idx) => (
                          <Badge key={idx} variant="secondary">
                            {resource}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex gap-2 pt-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => {
                        if (scanResult) {
                          securityScanner.resolveVulnerability(scanResult.scan_id, vuln.id, 'resolved');
                          toast.success('Vulnerability marked as resolved');
                        }
                      }}
                    >
                      Mark as Resolved
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => {
                        if (scanResult) {
                          securityScanner.resolveVulnerability(scanResult.scan_id, vuln.id, 'false_positive');
                          toast.success('Marked as false positive');
                        }
                      }}
                    >
                      False Positive
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* Compliance Tab */}
        <TabsContent value="compliance" className="space-y-4">
          {complianceReport ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Compliance Overview</CardTitle>
                  <CardDescription>
                    Overall Score: {complianceReport.compliance_score}/100
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {complianceReport.checks.map((check) => (
                    <div key={check.id} className="border-b pb-4 last:border-0">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h4 className="font-semibold">{check.name}</h4>
                          <p className="text-sm text-muted-foreground">{check.description}</p>
                        </div>
                        <Badge
                          variant={
                            check.status === 'compliant' ? 'default' :
                            check.status === 'non_compliant' ? 'destructive' :
                            'secondary'
                          }
                        >
                          {check.status}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Last checked: {check.last_checked.toLocaleString()}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {complianceReport.recommendations.map((rec, idx) => (
                      <li key={idx} className="text-sm flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 mt-0.5 text-yellow-600" />
                        {rec}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </>
          ) : (
            <Alert>
              <FileText className="h-4 w-4" />
              <AlertTitle>No Compliance Report</AlertTitle>
              <AlertDescription>
                Run a compliance check to generate a detailed report.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-4">
          {scanHistory.length === 0 ? (
            <Alert>
              <Clock className="h-4 w-4" />
              <AlertTitle>No Scan History</AlertTitle>
              <AlertDescription>
                Run your first security scan to start tracking history.
              </AlertDescription>
            </Alert>
          ) : (
            scanHistory.map((scan) => (
              <Card key={scan.scan_id} className="cursor-pointer hover:bg-accent/50 transition-colors" onClick={() => setScanResult(scan)}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">
                        {scan.completed_at.toLocaleDateString()} {scan.completed_at.toLocaleTimeString()}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {scan.summary.total} vulnerabilities found
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-2xl font-bold ${getScoreColor(scan.score)}`}>
                        {scan.score}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {Math.round(scan.duration_ms / 1000)}s
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
