import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ExternalLink, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { useNetwork } from '@/contexts/NetworkContext';

export interface PendingTransaction {
  hash: string;
  type: 'swap' | 'add_liquidity' | 'remove_liquidity';
  status: 'pending' | 'confirmed' | 'failed';
  timestamp: number;
  details?: {
    tokenIn?: string;
    tokenOut?: string;
    amount?: string;
  };
}

interface TransactionMonitorProps {
  transactions: PendingTransaction[];
  onRemove?: (hash: string) => void;
}

export const TransactionMonitor = ({ transactions, onRemove }: TransactionMonitorProps) => {
  const { chainId } = useNetwork();
  const [statuses, setStatuses] = useState<Record<string, 'pending' | 'confirmed' | 'failed'>>({});

  // Get block explorer URL based on chainId
  const getExplorerUrl = (txHash: string) => {
    const explorers: Record<number, string> = {
      1: 'https://etherscan.io/tx/',
      11155111: 'https://sepolia.etherscan.io/tx/',
      137: 'https://polygonscan.com/tx/',
      56: 'https://bscscan.com/tx/',
      97: 'https://testnet.bscscan.com/tx/',
    };
    return `${explorers[chainId] || explorers[1]}${txHash}`;
  };

  // Poll transaction status
  useEffect(() => {
    const checkTransactionStatus = async (tx: PendingTransaction) => {
      if (tx.status !== 'pending') return;

      try {
        // In a real implementation, you would check the transaction status on-chain
        // For now, we'll simulate it after 10 seconds
        setTimeout(() => {
          setStatuses(prev => ({
            ...prev,
            [tx.hash]: 'confirmed'
          }));
        }, 10000);
      } catch (error) {
        console.error('Error checking transaction:', error);
        setStatuses(prev => ({
          ...prev,
          [tx.hash]: 'failed'
        }));
      }
    };

    transactions.forEach(tx => {
      if (!statuses[tx.hash] && tx.status === 'pending') {
        checkTransactionStatus(tx);
      }
    });
  }, [transactions, statuses]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Loader2 className="h-4 w-4 animate-spin text-yellow-500" />;
      case 'confirmed':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'swap':
        return 'Swap';
      case 'add_liquidity':
        return 'Add Liquidity';
      case 'remove_liquidity':
        return 'Remove Liquidity';
      default:
        return type;
    }
  };

  if (transactions.length === 0) {
    return null;
  }

  return (
    <Card className="p-4">
      <h3 className="text-sm font-semibold mb-3">Recent Transactions</h3>
      <div className="space-y-2">
        {transactions.map((tx) => {
          const currentStatus = statuses[tx.hash] || tx.status;
          
          return (
            <div
              key={tx.hash}
              className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
            >
              <div className="flex items-center gap-3">
                {getStatusIcon(currentStatus)}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                      {getTypeLabel(tx.type)}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {currentStatus}
                    </Badge>
                  </div>
                  {tx.details && (
                    <p className="text-xs text-muted-foreground">
                      {tx.details.tokenIn && tx.details.tokenOut && (
                        <span>{tx.details.tokenIn} → {tx.details.tokenOut}</span>
                      )}
                      {tx.details.amount && (
                        <span className="ml-2">Amount: {tx.details.amount}</span>
                      )}
                    </p>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                >
                  <a
                    href={getExplorerUrl(tx.hash)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
                
                {currentStatus !== 'pending' && onRemove && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemove(tx.hash)}
                  >
                    ×
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
