import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useWhaileContracts } from '@/hooks/useWhaileContracts';
import { useNetwork } from '@/contexts/NetworkContext';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

/**
 * Component to display the status of Whaile smart contracts
 * Shows initialization status, network support, and any errors
 */
export const ContractStatus: React.FC = () => {
  const { isInitialized, isSupported, error } = useWhaileContracts();
  const { currentNetwork } = useNetwork();

  const getStatusIcon = () => {
    if (isInitialized && isSupported) {
      return <CheckCircle2 className="h-5 w-5 text-green-500" />;
    }
    if (!isSupported) {
      return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    }
    return <XCircle className="h-5 w-5 text-red-500" />;
  };

  const getStatusText = () => {
    if (isInitialized && isSupported) {
      return 'Connected';
    }
    if (!isSupported) {
      return 'Not Supported';
    }
    return 'Not Connected';
  };

  const getStatusVariant = (): "default" | "secondary" | "destructive" | "outline" => {
    if (isInitialized && isSupported) return 'default';
    if (!isSupported) return 'secondary';
    return 'destructive';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {getStatusIcon()}
          Whaile Contracts
        </CardTitle>
        <CardDescription>
          Smart contract integration status on {currentNetwork.displayName}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Status</span>
          <Badge variant={getStatusVariant()}>
            {getStatusText()}
          </Badge>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Network</span>
          <span className="text-sm text-muted-foreground">
            {currentNetwork.displayName} (Chain ID: {currentNetwork.chainId})
          </span>
        </div>

        {error && (
          <div className="rounded-lg bg-destructive/10 p-3">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {!isSupported && (
          <div className="rounded-lg bg-yellow-500/10 p-3">
            <p className="text-sm text-yellow-700 dark:text-yellow-500">
              Whaile contracts are not deployed on this network. Please switch to a supported network or deploy the contracts.
            </p>
          </div>
        )}

        {isInitialized && isSupported && (
          <div className="rounded-lg bg-green-500/10 p-3">
            <p className="text-sm text-green-700 dark:text-green-500">
              All contracts are initialized and ready to use.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
