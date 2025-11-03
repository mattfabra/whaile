import { ExternalLink, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { ExplorerService } from "@/services/blockchain/explorerService";
import { Button } from "@/components/ui/button";

export type TransactionToastType = 'loading' | 'success' | 'error';

interface TransactionToastProps {
  type: TransactionToastType;
  title: string;
  description?: string;
  txHash?: string;
  networkKey?: string;
  onViewExplorer?: () => void;
}

export function TransactionToast({
  type,
  title,
  description,
  txHash,
  networkKey,
  onViewExplorer
}: TransactionToastProps) {
  const getIcon = () => {
    switch (type) {
      case 'loading':
        return <Loader2 className="h-5 w-5 animate-spin text-primary" />;
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-destructive" />;
    }
  };

  const explorerName = networkKey ? ExplorerService.getExplorerName(networkKey) : 'Explorer';
  const explorerUrl = txHash && networkKey ? ExplorerService.getExplorerUrl(networkKey, 'tx', txHash) : null;

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5">{getIcon()}</div>
      <div className="flex-1 space-y-1">
        <p className="font-semibold text-sm">{title}</p>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
        {networkKey && type === 'loading' && (
          <p className="text-xs text-muted-foreground">
            Confirming on {networkKey.charAt(0).toUpperCase() + networkKey.slice(1)}
          </p>
        )}
        {explorerUrl && type === 'success' && (
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs"
            onClick={() => {
              if (onViewExplorer) {
                onViewExplorer();
              } else if (explorerUrl) {
                window.open(explorerUrl, '_blank', 'noopener,noreferrer');
              }
            }}
          >
            View on {explorerName}
            <ExternalLink className="ml-1 h-3 w-3" />
          </Button>
        )}
      </div>
    </div>
  );
}

// Helper functions to create toasts with proper configuration
export const createTransactionToast = {
  loading: (title: string, networkKey: string) => ({
    title,
    description: `Confirming on ${networkKey.charAt(0).toUpperCase() + networkKey.slice(1)}`,
    duration: Infinity,
  }),
  
  success: (title: string, description: string, txHash: string, networkKey: string) => ({
    title,
    description: (
      <TransactionToast
        type="success"
        title={title}
        description={description}
        txHash={txHash}
        networkKey={networkKey}
      />
    ),
    duration: 8000,
  }),
  
  error: (title: string, description: string) => ({
    title,
    description,
    variant: "destructive" as const,
    duration: 6000,
  }),
};
