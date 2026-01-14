/**
 * COMPONENT: StakingPools
 * 
 * Lista de pools de staking com saldos REAIS on-chain.
 * 
 * REGRAS IMUTÁVEIS (CADEADO):
 * 1. Saldos vêm de useOnchainAssets (ETH via getBalance, ERC20 via balanceOf)
 * 2. ETH Sepolia aparece como opção de staking
 * 3. Nenhum dado mockado para saldos
 */

import React, { useMemo, useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { stakingConfig } from "./config";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { Badge } from "@/components/ui/badge";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { StakingPoolList } from "./components/StakingPoolList";
import { StakingPoolSearch } from "./components/StakingPoolSearch";

interface StakingPoolsProps {
  onStake: (symbol: string) => void;
  isCompact?: boolean;
}

export const StakingPools: React.FC<StakingPoolsProps> = ({ 
  onStake, 
  isCompact = false 
}) => {
  const { isConnected, chainId } = useUnifiedWallet();
  
  // ═══════════════════════════════════════════════════════════════════
  // SALDOS ON-CHAIN REAIS (não mockados)
  // ═══════════════════════════════════════════════════════════════════
  const { assets: onchainAssets, getAssetBalance, isOnChain } = useOnchainAssets();
  const { prices } = useCryptoPrices();
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Fixed coins that should always be displayed
  const fixedCoins = ["BTC", "ETH", "USDT"];
  
  // Se chainId for null (WhAiLe wallet), assumir Ethereum Mainnet por padrão
  const effectiveChainId = chainId ?? 1;
  
  console.log('🏊 [STAKING POOLS] Current chainId:', chainId, '| Effective:', effectiveChainId, '| Connected:', isConnected, '| On-chain:', isOnChain);
  
  // Check if connected to a supported network
  const isNetworkSupported = stakingConfig.supportedNetworks.some(network => network.id === effectiveChainId) ||
    stakingConfig.testNetworks.some(network => network.id === effectiveChainId);
  
  // Get network name if connected
  const networkName = stakingConfig.supportedNetworks.find(network => network.id === effectiveChainId)?.name ||
    stakingConfig.testNetworks.find(network => network.id === effectiveChainId)?.name ||
    "Ethereum Mainnet";
  
  console.log('🏊 [STAKING POOLS] Network:', networkName, '| Supported:', isNetworkSupported);
  
  // Generate a memoized list of staking pools with REAL on-chain balances
  const enhancedPools = useMemo(() => {
    return stakingConfig.stakingPools.map(pool => {
      // Get REAL on-chain balance for this asset
      const userAmount = getAssetBalance(pool.symbol);
      const userHasAsset = userAmount > 0.001;
      
      // Check if this is a fixed coin
      const isFixedCoin = fixedCoins.includes(pool.symbol.toUpperCase());
      
      console.log(`💰 [STAKING POOLS] ${pool.symbol}: ${userAmount} (has: ${userHasAsset})`);
      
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
      
      // Then, sort by user-held assets (with on-chain balance)
      if (a.isHeld && !b.isHeld) return -1;
      if (!a.isHeld && b.isHeld) return 1;
      
      return 0;
    });
  }, [onchainAssets, getAssetBalance, fixedCoins]);
  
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
            {isConnected 
              ? (isNetworkSupported 
                ? `${networkName}${isOnChain ? ' 🔗' : ''}` 
                : "Rede não suportada")
              : "Demo Mode"}
          </Badge>
        )}
      </div>
      
      {!isCompact && (
        <StakingPoolSearch
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          showDropdown={showDropdown}
          setShowDropdown={setShowDropdown}
          dropdownRef={dropdownRef}
          filteredPools={filteredPools}
          onStake={onStake}
          prices={prices}
        />
      )}
      
      <StakingPoolList 
        pools={poolsToDisplay}
        onStake={onStake}
        prices={prices}
        isCompact={isCompact}
      />
    </Card>
  );
};
