import { useState } from 'react';
import { useNetwork } from '@/contexts/NetworkContext';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Globe, Check, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export const NetworkSwitcher = () => {
  const { 
    currentNetwork, 
    currentNetworkKey, 
    switchNetwork, 
    mainnets, 
    testnets,
    isTestnet,
    isLoading 
  } = useNetwork();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const handleNetworkChange = async (networkKey: string) => {
    const success = await switchNetwork(networkKey);
    
    if (success) {
      toast({
        title: 'Network switched',
        description: `Connected to ${currentNetwork.displayName}`,
      });
      setOpen(false);
    } else {
      toast({
        title: 'Network switch failed',
        description: 'Could not connect to the selected network',
        variant: 'destructive',
      });
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="gap-2 min-w-[180px]"
          disabled={isLoading}
        >
          <Globe className="h-4 w-4" />
          <span className="truncate">{currentNetwork.displayName}</span>
          {isTestnet && (
            <Badge variant="secondary" className="ml-auto text-xs">
              Test
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px] p-0" align="end">
        <div className="p-4 pb-2">
          <h4 className="font-semibold text-sm mb-1">Select Network</h4>
          <p className="text-xs text-muted-foreground">
            Choose a blockchain network
          </p>
        </div>

        <div className="max-h-[400px] overflow-y-auto">
          {/* Mainnets */}
          <div className="px-2 pb-2">
            <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
              Mainnets
            </div>
            <div className="space-y-1">
              {mainnets.map((network) => {
                const networkKey = Object.keys(SUPPORTED_NETWORKS).find(
                  key => SUPPORTED_NETWORKS[key].chainId === network.chainId
                );
                const isActive = currentNetwork.chainId === network.chainId;

                return (
                  <Button
                    key={network.chainId}
                    variant={isActive ? 'secondary' : 'ghost'}
                    className="w-full justify-start gap-3"
                    onClick={() => networkKey && handleNetworkChange(networkKey)}
                    disabled={isLoading}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-start">
                          <span className="text-sm font-medium">
                            {network.displayName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {network.nativeCurrency.symbol}
                          </span>
                        </div>
                      </div>
                      {isActive && <Check className="h-4 w-4" />}
                    </div>
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Testnets */}
          <div className="px-2 pb-2 border-t pt-2">
            <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground flex items-center gap-2">
              <AlertCircle className="h-3 w-3" />
              Testnets
            </div>
            <div className="space-y-1">
              {testnets.map((network) => {
                const networkKey = Object.keys(SUPPORTED_NETWORKS).find(
                  key => SUPPORTED_NETWORKS[key].chainId === network.chainId
                );
                const isActive = currentNetwork.chainId === network.chainId;

                return (
                  <Button
                    key={network.chainId}
                    variant={isActive ? 'secondary' : 'ghost'}
                    className="w-full justify-start gap-3"
                    onClick={() => networkKey && handleNetworkChange(networkKey)}
                    disabled={isLoading}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-start">
                          <span className="text-sm font-medium">
                            {network.displayName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {network.nativeCurrency.symbol}
                          </span>
                        </div>
                      </div>
                      {isActive && <Check className="h-4 w-4" />}
                    </div>
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-3 border-t bg-muted/30">
          <p className="text-xs text-muted-foreground">
            Chain ID: {currentNetwork.chainId}
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
};

// Import reference for the Object.keys usage
import { SUPPORTED_NETWORKS } from '@/services/wallet/networkService';
