
import React, { useMemo, useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { stakingConfig } from "./config";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { Badge } from "@/components/ui/badge";
import { Search, Wallet } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { Input } from "@/components/ui/input";
import { CryptoPrice } from "@/services/crypto/types";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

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
  const { prices } = useCryptoPrices();
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Fixed coins that should always be displayed
  const fixedCoins = ["BTC", "ETH", "USDT"];
  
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
      
      // Check if this is a fixed coin
      const isFixedCoin = fixedCoins.includes(pool.symbol.toUpperCase());
      
      // Add isHeld and userAmount properties to the pool
      return {
        ...pool,
        isHeld: userHasAsset,
        userAmount,
        isFixedCoin
      };
    }).sort((a, b) => {
      // First, sort by fixed coins
      if (a.isFixedCoin && !b.isFixedCoin) return -1;
      if (!a.isFixedCoin && b.isFixedCoin) return 1;
      
      // Then, sort by user-held assets
      if (a.isHeld && !b.isHeld) return -1;
      if (!a.isHeld && b.isHeld) return 1;
      
      // Finally, sort by featured status
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      
      return 0;
    });
  }, [assets, fixedCoins]);
  
  // Filter pools based on search query for the dropdown
  const filteredPools = useMemo(() => {
    if (!searchQuery) return enhancedPools;
    
    return enhancedPools.filter(pool => 
      pool.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pool.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [enhancedPools, searchQuery]);
  
  // For compact view, limit the number of pools shown
  const poolsToDisplay = isCompact 
    ? enhancedPools.slice(0, 3) 
    : enhancedPools.filter(pool => pool.isFixedCoin || pool.isHeld);
  
  // Handle clicks outside the dropdown to close it
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <Card className={`p-4 bg-muted/50 ${isCompact ? 'max-h-[300px] overflow-y-auto' : ''}`}>
      <div className="flex justify-between items-center mb-4">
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
      
      {!isCompact && (
        <div className="mb-4 relative" ref={dropdownRef}>
          <div className="relative">
            <Input
              placeholder="Search for other staking options..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setShowDropdown(true)}
              className="pr-10"
            />
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
          
          {showDropdown && filteredPools.length > 0 && (
            <div className="absolute z-10 mt-1 w-full bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
              {filteredPools.map((pool, i) => (
                <div 
                  key={i} 
                  className="flex items-center justify-between p-3 hover:bg-muted cursor-pointer"
                  onClick={() => {
                    onStake(pool.symbol);
                    setShowDropdown(false);
                    setSearchQuery("");
                  }}
                >
                  <div className="flex items-center">
                    {prices?.find(p => p.symbol === pool.symbol)?.image && (
                      <img 
                        src={prices.find(p => p.symbol === pool.symbol)?.image} 
                        alt={pool.symbol} 
                        className="w-6 h-6 mr-2 rounded-full" 
                      />
                    )}
                    <div>
                      <span className="font-medium">{pool.symbol}</span>
                      <span className="text-muted-foreground text-sm ml-2">{pool.name}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-success">{pool.apy} APY</span>
                    {pool.isHeld && (
                      <Badge variant="outline" className="text-xs">
                        {pool.userAmount.toFixed(4)}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      
      <div className="space-y-4">
        {poolsToDisplay.map((pool, i) => (
          <div 
            key={i} 
            className={`flex items-center justify-between p-3 rounded-lg 
              ${pool.isHeld ? 'bg-green-500/10 border border-green-500/20' : 'bg-background'} 
              ${isCompact ? 'p-3' : ''}`}
          >
            <div>
              <div className="flex items-center gap-2">
                {prices?.find(p => p.symbol === pool.symbol)?.image && (
                  <img 
                    src={prices.find(p => p.symbol === pool.symbol)?.image} 
                    alt={pool.symbol} 
                    className="w-6 h-6 mr-2 rounded-full" 
                  />
                )}
                <p className="font-medium">{pool.symbol}</p>
                {pool.featured && <Badge variant="outline" className="text-xs">Popular</Badge>}
                {pool.isHeld && (
                  <Badge variant="success" className="text-xs bg-green-600">
                    {pool.userAmount.toFixed(4)}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">Available: {pool.isHeld ? pool.userAmount.toFixed(4) : '0.0000'} {pool.symbol}</p>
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
        
        {!isCompact && enhancedPools.filter(pool => !pool.isFixedCoin && !pool.isHeld).length > 0 && (
          <div className="text-center text-sm text-muted-foreground mt-2">
            <Button 
              variant="ghost" 
              className="text-sm"
              onClick={() => {
                setShowDropdown(true);
                setSearchQuery("");
              }}
            >
              View {enhancedPools.filter(pool => !pool.isFixedCoin && !pool.isHeld).length} more staking options
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
};
