import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAdvancedSecurity } from '@/hooks/useAdvancedSecurity';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { Loader2, AlertTriangle, CheckCircle, XCircle, Info } from 'lucide-react';

export const TransactionSimulator: React.FC = () => {
  const { address } = useUnifiedWallet();
  const { simulateTransaction, isSimulating, simulationResult } = useAdvancedSecurity();
  
  const [toAddress, setToAddress] = useState('');
  const [value, setValue] = useState('');
  const [data, setData] = useState('0x');

  const handleSimulate = async () => {
    if (!address || !toAddress) return;
    
    await simulateTransaction(
      address,
      toAddress,
      data,
      value || '0'
    );
  };

  const getRecommendationBadge = (recommendation: string) => {
    switch (recommendation) {
      case 'safe':
        return <Badge className="bg-green-500 gap-1"><CheckCircle className="h-3 w-3" /> Safe</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-500 gap-1"><AlertTriangle className="h-3 w-3" /> Warning</Badge>;
      case 'danger':
        return <Badge variant="destructive" className="gap-1"><XCircle className="h-3 w-3" /> Danger</Badge>;
      default:
        return null;
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'high':
        return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'medium':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'low':
        return <Info className="h-4 w-4 text-blue-500" />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transaction Simulator</CardTitle>
        <CardDescription>
          Simulate transactions before execution to detect potential issues
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Input Form */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>From Address (Your Wallet)</Label>
            <Input value={address || 'Not connected'} disabled />
          </div>

          <div className="space-y-2">
            <Label>To Address</Label>
            <Input
              placeholder="0x..."
              value={toAddress}
              onChange={(e) => setToAddress(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Value (ETH)</Label>
            <Input
              type="number"
              placeholder="0.0"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Data (Optional)</Label>
            <Input
              placeholder="0x"
              value={data}
              onChange={(e) => setData(e.target.value)}
            />
          </div>

          <Button
            onClick={handleSimulate}
            disabled={!address || !toAddress || isSimulating}
            className="w-full"
          >
            {isSimulating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isSimulating ? 'Simulating...' : 'Simulate Transaction'}
          </Button>
        </div>

        {/* Simulation Results */}
        {simulationResult && (
          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Simulation Results</h3>
              {getRecommendationBadge(simulationResult.recommendation)}
            </div>

            {/* Risk Score */}
            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Risk Score</span>
                <span className="text-2xl font-bold">{simulationResult.riskScore}/100</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${
                    simulationResult.riskScore < 30
                      ? 'bg-green-500'
                      : simulationResult.riskScore < 60
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${simulationResult.riskScore}%` }}
                />
              </div>
            </div>

            {/* Gas Estimate */}
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Estimated Gas: {simulationResult.gasEstimate} Gwei
              </AlertDescription>
            </Alert>

            {/* State Changes */}
            {simulationResult.stateChanges.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium">Expected Changes</h4>
                {simulationResult.stateChanges.map((change, i) => (
                  <div key={i} className="p-3 border rounded-lg text-sm">
                    <Badge variant="outline" className="mb-2">{change.type}</Badge>
                    <p>{change.description}</p>
                    {change.amount && (
                      <p className="text-muted-foreground mt-1">Amount: {change.amount}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Warnings */}
            {simulationResult.warnings.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Security Warnings
                </h4>
                {simulationResult.warnings.map((warning, i) => (
                  <Alert key={i} variant={warning.severity === 'critical' ? 'destructive' : 'default'}>
                    {getSeverityIcon(warning.severity)}
                    <AlertDescription>
                      <p className="font-medium">{warning.message}</p>
                      {warning.details && (
                        <p className="text-sm text-muted-foreground mt-1">{warning.details}</p>
                      )}
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
