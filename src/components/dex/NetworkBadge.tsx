import { useNetwork } from "@/contexts/NetworkContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

export function NetworkBadge() {
  const { currentNetwork, switchNetwork, allNetworks, currentNetworkKey } = useNetwork();

  const isTestnet = currentNetwork.name.toLowerCase().includes('test') || 
                    currentNetwork.name.toLowerCase().includes('sepolia') ||
                    currentNetwork.name.toLowerCase().includes('amoy');

  const getNetworkIcon = (name: string) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('ethereum')) return '⟠';
    if (lowerName.includes('bsc') || lowerName.includes('binance')) return '⬤';
    if (lowerName.includes('polygon')) return '⬢';
    if (lowerName.includes('arbitrum')) return '◆';
    if (lowerName.includes('optimism')) return '○';
    if (lowerName.includes('base')) return '◇';
    if (lowerName.includes('avalanche')) return '▲';
    return '●';
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "gap-2 font-medium",
            isTestnet ? "border-orange-500/50 bg-orange-500/10" : "border-green-500/50 bg-green-500/10"
          )}
        >
          <Circle className={cn(
            "h-2 w-2 fill-current",
            isTestnet ? "text-orange-500" : "text-green-500"
          )} />
          <span className="text-sm">{getNetworkIcon(currentNetwork.name)}</span>
          <span className="hidden sm:inline">{currentNetwork.name}</span>
          <span className="sm:hidden">{currentNetwork.nativeCurrency.symbol}</span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 bg-background z-50">
        <DropdownMenuLabel>Switch Network</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {allNetworks.map((network) => {
          const isCurrentNetwork = network.chainId === currentNetwork.chainId;
          const networkIsTestnet = network.name.toLowerCase().includes('test') || 
                                   network.name.toLowerCase().includes('sepolia') ||
                                   network.name.toLowerCase().includes('amoy');
          
          // Find the network key by matching chainId
          const networkKey = Object.keys(allNetworks).find(key => {
            const net = allNetworks[key as any];
            return typeof net === 'object' && net?.chainId === network.chainId;
          });
          
          return (
            <DropdownMenuItem
              key={network.chainId}
              onClick={() => {
                if (!isCurrentNetwork && networkKey) {
                  switchNetwork(networkKey);
                }
              }}
              disabled={isCurrentNetwork}
              className={cn(
                "gap-2",
                isCurrentNetwork && "bg-accent"
              )}
            >
              <Circle className={cn(
                "h-2 w-2 fill-current",
                networkIsTestnet ? "text-orange-500" : "text-green-500"
              )} />
              <span className="text-sm">{getNetworkIcon(network.name)}</span>
              <span className="flex-1">{network.name}</span>
              {networkIsTestnet && (
                <Badge variant="outline" className="text-xs border-orange-500/50">
                  Testnet
                </Badge>
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
