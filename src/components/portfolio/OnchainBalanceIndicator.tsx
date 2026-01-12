
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { Badge } from "@/components/ui/badge";
import { Link2, Link2Off, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getNetworkInfo, isNetworkSupported, getNetworkName } from "@/config/networkMapping";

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
  
  const networkInfo = getNetworkInfo(chainId);
  const isSupported = isNetworkSupported(chainId);
  const networkName = getNetworkName(chainId);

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

  // Rede não suportada
  if (!isSupported) {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="destructive" className="gap-1">
          <AlertTriangle className="w-3 h-3" />
          {networkName}
        </Badge>
        {account && (
          <Badge variant="outline" className="font-mono text-xs">
            {account.slice(0, 6)}...{account.slice(-4)}
          </Badge>
        )}
        <span className="text-xs text-destructive">
          Troque para uma rede suportada
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Badge variant="default" className="gap-1 bg-green-500/10 text-green-600 border-green-500/20">
        <Link2 className="w-3 h-3" />
        {networkInfo?.icon} {networkName}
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
