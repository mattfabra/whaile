
import React, { RefObject, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/components/trading/utils/formatters";
import { CryptoPrice } from "@/services/crypto/types";

interface StakingPool {
  symbol: string;
  name: string;
  apy: string;
  isHeld: boolean;
  userAmount: number;
  isFixedCoin: boolean;
}

interface StakingPoolSearchProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  showDropdown: boolean;
  setShowDropdown: (show: boolean) => void;
  dropdownRef: RefObject<HTMLDivElement>;
  filteredPools: StakingPool[];
  onStake: (symbol: string) => void;
  prices?: CryptoPrice[];
}

export const StakingPoolSearch: React.FC<StakingPoolSearchProps> = ({
  searchQuery,
  setSearchQuery,
  showDropdown,
  setShowDropdown,
  dropdownRef,
  filteredPools,
  onStake,
  prices
}) => {
  // Format asset amount for display
  const formatAssetAmount = (amount: number) => {
    return formatCurrency(amount, amount < 1 ? 4 : 3);
  };

  return (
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
                <span className="text-success">{pool.apy}</span>
                {pool.isHeld && (
                  <Badge variant="outline" className="text-xs">
                    {formatAssetAmount(pool.userAmount)}
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
