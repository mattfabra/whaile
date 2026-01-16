import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNetwork } from '@/contexts/NetworkContext';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { Check, Globe, Lock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export const ChainSelector: React.FC = () => {
  const { currentNetwork, currentNetworkKey, switchNetwork, allNetworks, isLoading } = useNetwork();
  const { walletType } = useUnifiedWallet();

  // 🔒 Se a wallet externa está conectada, não permitir mudança de rede pelo app
  const isExternalWallet = walletType === 'external';

  const handleNetworkSwitch = async (networkKey: string) => {
    // Bloquear mudança de rede quando usando wallet externa
    if (isExternalWallet) return;
    await switchNetwork(networkKey);
  };

  // Se usando wallet externa, mostrar versão simplificada (apenas display)
  if (isExternalWallet) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              variant="outline" 
              className="gap-2 py-2 px-3 cursor-help"
            >
              <Lock className="h-3 w-3" />
              {currentNetwork.name}
              {currentNetwork.isTestnet && (
                <Badge variant="secondary" className="ml-1 text-xs">Testnet</Badge>
              )}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>Rede controlada pela MetaMask</p>
            <p className="text-xs text-muted-foreground">Mude a rede diretamente na sua wallet</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2" disabled={isLoading}>
          <Globe className="h-4 w-4" />
          {currentNetwork.name}
          {currentNetwork.isTestnet && (
            <Badge variant="secondary" className="ml-1">Testnet</Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 bg-popover border border-border">
        <DropdownMenuLabel>Select Network</DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Mainnets
        </DropdownMenuLabel>
        {allNetworks
          .filter(n => !n.isTestnet)
          .map((network) => {
            const networkKey = Object.keys(allNetworks).find(
              key => allNetworks[key as any] === network
            );
            return (
              <DropdownMenuItem
                key={network.chainId}
                onClick={() => networkKey && handleNetworkSwitch(networkKey)}
                className="flex items-center justify-between"
              >
                <span>{network.name}</span>
                {currentNetwork.chainId === network.chainId && (
                  <Check className="h-4 w-4" />
                )}
              </DropdownMenuItem>
            );
          })}
        
        <DropdownMenuSeparator />
        
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Testnets
        </DropdownMenuLabel>
        {allNetworks
          .filter(n => n.isTestnet)
          .map((network) => {
            const networkKey = Object.keys(allNetworks).find(
              key => allNetworks[key as any] === network
            );
            return (
              <DropdownMenuItem
                key={network.chainId}
                onClick={() => networkKey && handleNetworkSwitch(networkKey)}
                className="flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  {network.name}
                  <Badge variant="outline" className="text-xs">Test</Badge>
                </span>
                {currentNetwork.chainId === network.chainId && (
                  <Check className="h-4 w-4" />
                )}
              </DropdownMenuItem>
            );
          })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
