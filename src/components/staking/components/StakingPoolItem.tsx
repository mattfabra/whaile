
import React from "react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/components/trading/utils/formatters";
import { CryptoPrice } from "@/services/crypto/types";

interface StakingPoolItemProps {
  symbol: string;
  apy: string;
  isHeld: boolean;
  userAmount: number;
  onStake: (symbol: string) => void;
  prices?: CryptoPrice[];
  isCompact?: boolean;
}

export const StakingPoolItem: React.FC<StakingPoolItemProps> = ({
  symbol,
  apy,
  isHeld,
  userAmount,
  onStake,
  prices,
  isCompact = false
}) => {
  // Format asset amount for display
  const formatAssetAmount = (amount: number) => {
    return formatCurrency(amount, amount < 1 ? 4 : 3);
  };

  return (
    <div 
      className={`flex items-center justify-between p-3 rounded-lg 
        ${isHeld ? 'bg-green-500/10 border border-green-500/20' : 'bg-background'} 
        ${isCompact ? 'p-3' : ''}`}
    >
      <div>
        <div className="flex items-center gap-2">
          {prices?.find(p => p.symbol === symbol)?.image && (
            <img 
              src={prices.find(p => p.symbol === symbol)?.image} 
              alt={symbol} 
              className="w-6 h-6 mr-2 rounded-full" 
            />
          )}
          <p className="font-medium">{symbol}</p>
        </div>
        <p className="text-sm text-muted-foreground">Available: {isHeld ? formatAssetAmount(userAmount) : '0'} {symbol}</p>
      </div>
      <div className="text-right">
        <p className="text-success font-medium">{apy}</p>
        <Button 
          size="sm" 
          variant={isHeld ? "default" : "outline"}
          className={`mt-1 ${isHeld ? 'bg-green-600 hover:bg-green-700' : ''}`}
          onClick={() => onStake(symbol)}
        >
          Stake
        </Button>
      </div>
    </div>
  );
};
