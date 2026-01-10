
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { Badge } from "@/components/ui/badge";
import { Link2, Link2Off, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OnchainBalanceIndicatorProps {
  isLoading?: boolean;
  lastUpdated?: Date | null;
  onRefresh?: () => void;
}

export const OnchainBalanceIndicator = ({
  isLoading,
  lastUpdated,
  onRefresh
}: OnchainBalanceIndicatorProps) => {
  const { isConnected, chainId, account } = useWalletConnection();

  const getNetworkName = (id: number | null) => {
    switch (id) {
      case 1: return 'Ethereum';
      case 11155111: return 'Sepolia';
      case 137: return 'Polygon';
      case 56: return 'BSC';
      default: return 'Unknown';
    }
  };

  if (!isConnected) {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="gap-1 text-muted-foreground">
          <Link2Off className="w-3 h-3" />
          Demo Mode
        </Badge>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Badge variant="default" className="gap-1 bg-green-500/10 text-green-600 border-green-500/20">
        <Link2 className="w-3 h-3" />
        {getNetworkName(chainId)}
      </Badge>
      
      {account && (
        <Badge variant="outline" className="font-mono text-xs">
          {account.slice(0, 6)}...{account.slice(-4)}
        </Badge>
      )}
      
      {onRefresh && (
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={onRefresh}
          disabled={isLoading}
        >
          <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      )}
      
      {lastUpdated && (
        <span className="text-xs text-muted-foreground">
          {lastUpdated.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
        </span>
      )}
    </div>
  );
};
