import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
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
  const { address, isConnected } = useUnifiedWallet();

  if (!isConnected && !address) {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="gap-1 text-muted-foreground">
          <Link2Off className="w-3 h-3" />
          Modo Demonstração
        </Badge>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 flex-nowrap">
      <Badge variant="default" className="gap-1 bg-green-500/10 text-green-600 border-green-500/20 shrink-0">
        <Link2 className="w-3 h-3" />
        Conectado
      </Badge>
      
      {address && (
        <Badge variant="outline" className="font-mono text-xs gap-1 shrink-0">
          {address.slice(0, 6)}...{address.slice(-4)}
        </Badge>
      )}
      
      {onRefresh && (
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0"
          onClick={onRefresh}
          disabled={isLoading}
        >
          <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      )}
      
      {lastUpdated && (
        <span className="text-xs text-muted-foreground hidden sm:inline shrink-0">
          {lastUpdated.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
        </span>
      )}
    </div>
  );
};
