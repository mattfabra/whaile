
import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { stakingConfig } from "./config";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { Badge } from "@/components/ui/badge";
import { Wallet } from "lucide-react";

interface StakingPoolsProps {
  onStake: (symbol: string) => void;
  isCompact?: boolean;
}

export const StakingPools: React.FC<StakingPoolsProps> = ({ 
  onStake, 
  isCompact = false 
}) => {
  const { isConnected, chainId } = useWalletConnection();
  
  console.log("ChainId no StakingPools:", chainId);
  
  // Check if connected to a supported network
  const isMainnetSupported = chainId ? 
    stakingConfig.supportedNetworks.some(network => network.id === chainId) :
    false;
    
  const isTestnetSupported = chainId ? 
    stakingConfig.testNetworks.some(network => network.id === chainId) :
    false;
    
  const isNetworkSupported = isMainnetSupported || isTestnetSupported;
  
  // Get network name if connected
  const networkName = chainId ? 
    (isMainnetSupported 
      ? stakingConfig.supportedNetworks.find(network => network.id === chainId)?.name 
      : (isTestnetSupported 
          ? stakingConfig.testNetworks.find(network => network.id === chainId)?.name 
          : "Rede não suportada")) || "Rede desconhecida" :
    null;
  
  // Se for compacto, mostrar apenas os primeiros 2 pools
  const poolsToDisplay = isCompact 
    ? stakingConfig.stakingPools.slice(0, 2) 
    : stakingConfig.stakingPools;

  return (
    <Card className={`p-4 bg-muted/50 ${isCompact ? 'max-h-[300px] overflow-y-auto' : ''}`}>
      <div className="flex justify-between items-center mb-2">
        <h3 className="font-medium">
          {isCompact ? "Opções de Staking" : "Pools Disponíveis"}
        </h3>
        
        {!isCompact && (
          <Badge 
            variant={isConnected ? (isNetworkSupported ? "success" : "destructive") : "outline"}
            className="flex items-center gap-1.5"
          >
            <Wallet className="h-3 w-3" />
            {isConnected 
              ? (isNetworkSupported 
                ? networkName 
                : "Rede não suportada")
              : "Demo Mode"}
          </Badge>
        )}
      </div>
      
      <div className="space-y-4">
        {poolsToDisplay.map((pool, i) => (
          <div key={i} className={`flex items-center justify-between p-2 bg-background rounded-lg ${isCompact ? 'p-3' : ''}`}>
            <div>
              <p className="font-medium">{pool.name}</p>
              <p className="text-sm text-muted-foreground">TVL: {pool.tvl}</p>
            </div>
            <div className="text-right">
              <p className="text-success font-medium">{pool.apy} APY</p>
              <Button 
                size="sm" 
                variant={isCompact ? "default" : "outline"}
                className="mt-1"
                onClick={() => onStake(pool.symbol)}
              >
                Stake
              </Button>
            </div>
          </div>
        ))}
        
        {isCompact && stakingConfig.stakingPools.length > 2 && (
          <div className="text-center text-xs text-muted-foreground mt-2">
            +{stakingConfig.stakingPools.length - 2} outras opções disponíveis
          </div>
        )}
      </div>
    </Card>
  );
};
