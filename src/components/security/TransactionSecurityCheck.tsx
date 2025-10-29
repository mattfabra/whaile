import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Shield, AlertTriangle, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { useTransactionSecurity, TransactionSecurityParams, SecurityCheck } from '@/hooks/useTransactionSecurity';
import { useMEVProtection } from '@/hooks/useMEVProtection';

interface TransactionSecurityCheckProps {
  params: TransactionSecurityParams;
  onProceed: () => void;
  onCancel: () => void;
  autoCheck?: boolean;
}

export const TransactionSecurityCheck = ({
  params,
  onProceed,
  onCancel,
  autoCheck = true
}: TransactionSecurityCheckProps) => {
  const { checkTransaction, isChecking, lastCheck } = useTransactionSecurity();
  const { analyzeMEVRisk, config: mevConfig, isAnalyzing } = useMEVProtection();
  const [securityCheck, setSecurityCheck] = useState<SecurityCheck | null>(null);
  const [mevAnalysis, setMevAnalysis] = useState<any>(null);

  useEffect(() => {
    if (autoCheck) {
      performChecks();
    }
  }, [autoCheck]);

  const performChecks = async () => {
    // Run security checks
    const security = await checkTransaction(params);
    setSecurityCheck(security);

    // Run MEV analysis for swap transactions
    if (params.type === 'swap' && params.tokenIn && params.tokenOut) {
      const mev = await analyzeMEVRisk(params.tokenIn, params.tokenOut, params.amountIn);
      setMevAnalysis(mev);
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return 'text-success';
      case 'medium': return 'text-warning';
      case 'high': return 'text-destructive';
      case 'critical': return 'text-destructive';
      default: return 'text-muted-foreground';
    }
  };

  const getRiskIcon = (risk: string) => {
    switch (risk) {
      case 'low': return <CheckCircle2 className="h-5 w-5 text-success" />;
      case 'medium': return <AlertTriangle className="h-5 w-5 text-warning" />;
      case 'high': return <AlertTriangle className="h-5 w-5 text-destructive" />;
      case 'critical': return <XCircle className="h-5 w-5 text-destructive" />;
      default: return <Shield className="h-5 w-5" />;
    }
  };

  if (isChecking || isAnalyzing) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center space-x-3">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-lg">Analyzing transaction security...</p>
        </div>
      </Card>
    );
  }

  if (!securityCheck) {
    return (
      <Card className="p-6">
        <Button onClick={performChecks} className="w-full">
          <Shield className="h-4 w-4 mr-2" />
          Run Security Check
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {getRiskIcon(securityCheck.risk)}
          <div>
            <h3 className="font-semibold text-lg">Security Analysis</h3>
            <p className="text-sm text-muted-foreground">
              Risk Level: <span className={getRiskColor(securityCheck.risk)}>
                {securityCheck.risk.toUpperCase()}
              </span>
            </p>
          </div>
        </div>
        <Badge variant={securityCheck.passed ? 'default' : 'destructive'}>
          {securityCheck.passed ? 'Safe to Proceed' : 'Blocked'}
        </Badge>
      </div>

      {/* Block Reasons */}
      {securityCheck.blockReasons && securityCheck.blockReasons.length > 0 && (
        <Alert variant="destructive">
          <XCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Transaction Blocked:</strong>
            <ul className="mt-2 space-y-1 list-disc list-inside">
              {securityCheck.blockReasons.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Warnings */}
      {securityCheck.warnings.length > 0 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Warnings:</strong>
            <ul className="mt-2 space-y-1 list-disc list-inside">
              {securityCheck.warnings.map((warning, idx) => (
                <li key={idx}>{warning}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* MEV Analysis */}
      {mevAnalysis && (
        <div className="space-y-2">
          <h4 className="font-semibold flex items-center">
            <Shield className="h-4 w-4 mr-2" />
            MEV Protection Analysis
          </h4>
          <div className="space-y-1">
            {mevAnalysis.recommendations.map((rec: string, idx: number) => (
              <p key={idx} className="text-sm text-muted-foreground">• {rec}</p>
            ))}
          </div>
          {mevAnalysis.estimatedSavings && (
            <p className="text-sm text-success font-medium">
              Estimated savings with MEV protection: ${mevAnalysis.estimatedSavings.toFixed(2)}
            </p>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-4">
        <Button
          variant="outline"
          onClick={onCancel}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          onClick={onProceed}
          disabled={!securityCheck.passed}
          className="flex-1"
        >
          {securityCheck.passed ? 'Proceed' : 'Blocked'}
        </Button>
      </div>
    </Card>
  );
};
