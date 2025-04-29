
import React, { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { stakingConfig } from "./config";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { Badge } from "@/components/ui/badge";
import { Wallet } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";

interface StakingPoolsProps {
  onStake: (symbol: string) => void;
  isCompact?: boolean;
}

export const StakingPools: React.FC<StakingPoolsProps> = ({ 
  onStake, 
  isCompact = false 
}) => {
  const { isConnected, chainId } = useWalletConnection();
  const { assets } = useWallet();
  
  // Check if connected to a supported network
  const isNetworkSupported = chainId ? 
    stakingConfig.supportedNetworks.some(network => network.id === chainId) :
    false;
  
  // Get network name if connected
  const networkName = chainId ? 
    stakingConfig.supportedNetworks.find(network => network.id === chainId)?.name || "Unknown Network" :
    null;
  
  // Generate a memoized list of staking pools with availability flags
  const enhancedPools = useMemo(() => {
    return stakingConfig.stakingPools.map(pool => {
      // Check if user has this asset in their wallet
      const userHasAsset = assets.some(
        asset => asset.symbol.toUpperCase() === pool.symbol.toUpperCase() && asset.amount > 0.001
      );
      
      // Get actual amount if user has the asset
      const userAmount = userHasAsset 
        ? assets.find(asset => asset.symbol.toUpperCase() === pool.symbol.toUpperCase())?.amount || 0
        : 0;
      
      // Add isHeld and userAmount properties to the pool
      return {
        ...pool,
        isHeld: userHasAsset,
        userAmount
      };
    }).sort((a, b) => {
      // Sort by user-held assets first, then by featured status
      if (a.isHeld && !b.isHeld) return -1;
      if (!a.isHeld && b.isHeld) return 1;
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      return 0;
    });
  }, [assets]);
  
  // For compact view, limit the number of pools shown
  const poolsToDisplay = isCompact 
    ? enhancedPools.slice(0, 2) 
    : enhancedPools;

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
          <div 
            key={i} 
            className={`flex items-center justify-between p-2 rounded-lg 
              ${pool.isHeld ? 'bg-green-500/10 border border-green-500/20' : 'bg-background'} 
              ${isCompact ? 'p-3' : ''}`}
          >
            <div>
              <div className="flex items-center gap-2">
                <p className="font-medium">{pool.name}</p>
                {pool.featured && <Badge variant="outline" className="text-xs">Popular</Badge>}
                {pool.isHeld && (
                  <Badge variant="success" className="text-xs bg-green-600">
                    {pool.userAmount.toFixed(4)} {pool.symbol}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">TVL: {pool.tvl}</p>
            </div>
            <div className="text-right">
              <p className="text-success font-medium">{pool.apy} APY</p>
              <Button 
                size="sm" 
                variant={pool.isHeld ? "default" : "outline"}
                className={`mt-1 ${pool.isHeld ? 'bg-green-600 hover:bg-green-700' : ''}`}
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
