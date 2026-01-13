import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { useTransactionHistory } from "@/hooks/useTransactionHistory";
import { ExternalLink, RefreshCw, ArrowUpRight, ArrowDownLeft, Link, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ExplorerService } from "@/services/blockchain/explorerService";

export function TransactionHistory() {
  const { address, walletType } = useUnifiedWallet();
  const { currentNetwork, currentNetworkKey } = useNetwork();
  const { transactions, loading, error, fetchTransactions } = useTransactionHistory(address || "", currentNetworkKey);

  useEffect(() => {
    if (address) {
      fetchTransactions();
    }
  }, [address, currentNetwork]);

  const getExplorerUrl = (hash: string) => {
    return ExplorerService.getExplorerUrl(currentNetworkKey, 'tx', hash);
  };

  const truncateHash = (hash: string) => {
    return `${hash.slice(0, 10)}...${hash.slice(-8)}`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  const getWalletIcon = () => {
    if (walletType === 'external') return <Link className="h-3 w-3" />;
    return <Wallet className="h-3 w-3" />;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <CardTitle>Transaction History</CardTitle>
          <Badge variant={walletType === 'external' ? 'default' : 'secondary'} className="gap-1">
            {getWalletIcon()}
            {walletType === 'external' ? 'On-Chain' : 'WhAiLe'}
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={fetchTransactions}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="text-sm text-destructive mb-4">
            {error}
          </div>
        )}
        
        {transactions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            {loading ? "Loading transactions..." : "No transactions found"}
          </p>
        ) : (
          <div className="space-y-2">
            {transactions.map((tx) => (
              <div
                key={tx.hash}
                className="flex items-center justify-between p-3 rounded-lg border"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`p-2 rounded-full ${
                    tx.from.toLowerCase() === address?.toLowerCase()
                      ? 'bg-destructive/10'
                      : 'bg-primary/10'
                  }`}>
                    {tx.from.toLowerCase() === address?.toLowerCase() ? (
                      <ArrowUpRight className="h-4 w-4 text-destructive" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">
                        {truncateHash(tx.hash)}
                      </span>
                      <Badge variant={tx.isError === "0" ? "default" : "destructive"}>
                        {tx.isError === "0" ? "Success" : "Failed"}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {formatDate(parseInt(tx.timeStamp))}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="font-medium">
                      {parseFloat(tx.value) / 1e18} {currentNetwork.nativeCurrency.symbol}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      const url = getExplorerUrl(tx.hash);
                      if (url) window.open(url, '_blank', 'noopener,noreferrer');
                    }}
                    disabled={!getExplorerUrl(tx.hash)}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
