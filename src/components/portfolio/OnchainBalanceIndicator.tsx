import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { Badge } from "@/components/ui/badge";
import { Link2, Link2Off, RefreshCw, AlertTriangle, Wallet } from "lucide-react";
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
  const { isConnected: isExternalConnected, chainId: externalChainId } = useWalletConnection();
  const { address, isConnected, walletType, chainId: unifiedChainId } = useUnifiedWallet();
  
  // Usar chainId do UnifiedWallet (que já tem a lógica correta)
  const activeChainId = unifiedChainId || externalChainId;
  
  const networkInfo = getNetworkInfo(activeChainId);
  const isSupported = isNetworkSupported(activeChainId);
  const networkName = getNetworkName(activeChainId);

  // Ícone baseado no tipo de wallet
  const getWalletIcon = () => {
    if (walletType === 'external') return '🦊';
    if (walletType === 'whaile') return '🐳';
    return null;
  };

  if (!isConnected && !address) {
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
  if (!isSupported && activeChainId) {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="destructive" className="gap-1">
          <AlertTriangle className="w-3 h-3" />
          {networkName}
        </Badge>
        {address && (
          <Badge variant="outline" className="font-mono text-xs gap-1">
            {getWalletIcon()} {address.slice(0, 6)}...{address.slice(-4)}
          </Badge>
        )}
        <span className="text-xs text-destructive">
          Troque para uma rede suportada
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Badge variant="default" className="gap-1 bg-green-500/10 text-green-600 border-green-500/20">
        <Link2 className="w-3 h-3" />
        {networkInfo?.icon} {networkName}
      </Badge>
      
      {/* 🔥 CRITICAL: Usar address do UnifiedWallet, não do WalletConnection */}
      {address && (
        <Badge variant="outline" className="font-mono text-xs gap-1">
          <span>{getWalletIcon()}</span>
          {address.slice(0, 6)}...{address.slice(-4)}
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
