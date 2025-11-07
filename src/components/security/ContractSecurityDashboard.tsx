import { useEffect, useState } from 'react';
import { Shield, AlertTriangle, CheckCircle, Info, XCircle, TrendingUp, FileText, Download } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { contractAuditService, AuditReport, SecurityIssue } from '@/services/security/contractAuditService';
import { useToast } from '@/hooks/use-toast';

export const ContractSecurityDashboard = () => {
  const [reports, setReports] = useState<Map<string, AuditReport>>(new Map());
  const [overallScore, setOverallScore] = useState<number>(0);
  const [totalIssues, setTotalIssues] = useState<number>(0);
  const [criticalIssues, setCriticalIssues] = useState<number>(0);
  const [highIssues, setHighIssues] = useState<number>(0);
  const [systemRecommendations, setSystemRecommendations] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedContract, setSelectedContract] = useState<string>('');
  const { toast } = useToast();

  useEffect(() => {
    runAudit();
  }, []);

  const runAudit = async () => {
    setIsLoading(true);
    try {
      const result = await contractAuditService.generateConsolidatedReport();
      setReports(result.reports);
      setOverallScore(result.overallScore);
      setTotalIssues(result.totalIssues);
      setCriticalIssues(result.criticalIssues);
      setHighIssues(result.highIssues);
      setSystemRecommendations(result.systemRecommendations);
      
      if (result.reports.size > 0) {
        setSelectedContract(Array.from(result.reports.keys())[0]);
      }

      toast({
        title: 'Auditoria Concluída',
        description: `${result.reports.size} contratos analisados. Score geral: ${result.overallScore.toFixed(1)}/100`,
      });
    } catch (error) {
      toast({
        title: 'Erro na Auditoria',
        description: 'Falha ao executar análise de segurança',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityColor = (severity: SecurityIssue['severity']) => {
    switch (severity) {
      case 'critical': return 'text-destructive';
      case 'high': return 'text-orange-500';
      case 'medium': return 'text-yellow-500';
      case 'low': return 'text-blue-500';
      case 'info': return 'text-green-500';
    }
  };

  const getSeverityIcon = (severity: SecurityIssue['severity']) => {
    switch (severity) {
      case 'critical': return <XCircle className="h-5 w-5" />;
      case 'high': return <AlertTriangle className="h-5 w-5" />;
      case 'medium': return <AlertTriangle className="h-5 w-5" />;
      case 'low': return <Info className="h-5 w-5" />;
      case 'info': return <CheckCircle className="h-5 w-5" />;
    }
  };

  const exportReport = () => {
    const reportData = {
      timestamp: new Date().toISOString(),
      overallScore,
      totalIssues,
      criticalIssues,
      highIssues,
      systemRecommendations,
      contracts: Array.from(reports.entries()).map(([name, report]) => ({
        name,
        ...report
      }))
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `whaile-security-audit-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: 'Relatório Exportado',
      description: 'Arquivo JSON salvo com sucesso'
    });
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    if (score >= 40) return 'text-orange-500';
    return 'text-destructive';
  };

  const selectedReport = selectedContract ? reports.get(selectedContract) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Security Audit Dashboard</h1>
            <p className="text-muted-foreground">Análise de Segurança dos Smart Contracts</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={runAudit} disabled={isLoading}>
            {isLoading ? 'Auditando...' : 'Executar Auditoria'}
          </Button>
          <Button variant="outline" onClick={exportReport} disabled={reports.size === 0}>
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Overall Score */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className={`text-4xl font-bold ${getScoreColor(overallScore)}`}>
              {overallScore.toFixed(0)}
            </div>
            <div className="flex-1">
              <div className="text-sm text-muted-foreground mb-1">Security Score</div>
              <Progress value={overallScore} className="h-2" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold">{totalIssues}</div>
              <div className="text-sm text-muted-foreground">Total Issues</div>
            </div>
            <FileText className="h-8 w-8 text-muted-foreground" />
          </div>
        </Card>

        <Card className="p-6 border-destructive/50">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-destructive">{criticalIssues}</div>
              <div className="text-sm text-muted-foreground">Critical</div>
            </div>
            <XCircle className="h-8 w-8 text-destructive" />
          </div>
        </Card>

        <Card className="p-6 border-orange-500/50">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-orange-500">{highIssues}</div>
              <div className="text-sm text-muted-foreground">High Severity</div>
            </div>
            <AlertTriangle className="h-8 w-8 text-orange-500" />
          </div>
        </Card>
      </div>

      {/* System Recommendations */}
      {systemRecommendations.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Recomendações do Sistema
          </h3>
          <div className="space-y-2">
            {systemRecommendations.map((rec, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm">
                <span className="text-muted-foreground">{idx + 1}.</span>
                <span>{rec}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Contract Details */}
      <Tabs value={selectedContract} onValueChange={setSelectedContract}>
        <TabsList className="grid grid-cols-6 w-full">
          {Array.from(reports.keys()).map(contractName => (
            <TabsTrigger key={contractName} value={contractName}>
              {contractName.replace('Whaile', '')}
            </TabsTrigger>
          ))}
        </TabsList>

        {Array.from(reports.entries()).map(([contractName, report]) => (
          <TabsContent key={contractName} value={contractName} className="space-y-4">
            {/* Contract Overview */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold">{contractName}</h3>
                <Badge variant={report.securityScore >= 80 ? 'default' : 'destructive'}>
                  Score: {report.securityScore.toFixed(1)}/100
                </Badge>
              </div>

              <div className="grid grid-cols-5 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-destructive">{report.criticalIssues}</div>
                  <div className="text-xs text-muted-foreground">Critical</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-orange-500">{report.highIssues}</div>
                  <div className="text-xs text-muted-foreground">High</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-yellow-500">{report.mediumIssues}</div>
                  <div className="text-xs text-muted-foreground">Medium</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-blue-500">{report.lowIssues}</div>
                  <div className="text-xs text-muted-foreground">Low</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-500">{report.infoIssues}</div>
                  <div className="text-xs text-muted-foreground">Info</div>
                </div>
              </div>
            </Card>

            {/* Gas Analysis */}
            <Card className="p-6">
              <h4 className="font-semibold mb-3">⛽ Gas Analysis</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Average Gas Cost:</span>
                  <span className="font-mono">{report.gasAnalysis.averageGasCost.toLocaleString()} gas</span>
                </div>
                {report.gasAnalysis.optimizationOpportunities.length > 0 && (
                  <div className="mt-4">
                    <div className="text-sm font-medium mb-2">Optimization Opportunities:</div>
                    <ul className="space-y-1">
                      {report.gasAnalysis.optimizationOpportunities.map((opp, idx) => (
                        <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                          <span>•</span>
                          <span>{opp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Card>

            {/* Issues List */}
            <div className="space-y-3">
              <h4 className="font-semibold">🔍 Security Issues</h4>
              {report.issues.length === 0 ? (
                <Card className="p-6 text-center text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-500" />
                  <p>Nenhum issue detectado</p>
                </Card>
              ) : (
                report.issues.map(issue => (
                  <Card key={issue.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={getSeverityColor(issue.severity)}>
                        {getSeverityIcon(issue.severity)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold">{issue.title}</span>
                          <Badge variant="outline" className="text-xs">
                            {issue.category}
                          </Badge>
                          <Badge variant={issue.status === 'fixed' ? 'default' : 'secondary'} className="text-xs">
                            {issue.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{issue.description}</p>
                        <div className="text-xs font-mono text-muted-foreground mb-2">
                          📍 {issue.location}
                        </div>
                        <div className="text-sm bg-muted p-2 rounded-md">
                          <span className="font-medium">💡 Recomendação: </span>
                          {issue.recommendation}
                        </div>
                        {issue.cwe && (
                          <div className="text-xs text-muted-foreground mt-2">
                            CWE: {issue.cwe}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>

            {/* Recommendations */}
            {report.recommendations.length > 0 && (
              <Card className="p-6">
                <h4 className="font-semibold mb-3">📋 Recomendações</h4>
                <ul className="space-y-2">
                  {report.recommendations.map((rec, idx) => (
                    <li key={idx} className="text-sm flex items-start gap-2">
                      <span className="text-muted-foreground">{idx + 1}.</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};
