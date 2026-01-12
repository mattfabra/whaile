
import React, { useEffect, useState } from "react";
import { Asset } from "@/types/wallet";
import { AssetListItem } from "./AssetListItem";
import { CryptoPrice } from "@/services/crypto/types";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { MOCK_TOKEN_PRICES } from "@/config/knownTokens";

interface AssetListProps {
  assets: Asset[];
  prices: CryptoPrice[];
}

export const AssetList = ({ assets, prices }: AssetListProps) => {
  const [refreshKey, setRefreshKey] = useState(0);
  
  // Listen for portfolio updates to refresh the list
  useEffect(() => {
    const handlePortfolioUpdate = () => {
      setRefreshKey(prev => prev + 1);
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdate);
    return () => {
      window.removeEventListener('portfolio-updated', handlePortfolioUpdate);
    };
  }, []);

  if (assets.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-4">
        No assets in your portfolio
      </div>
    );
  }

  // Helper para obter preço com fallback para mock
  const getPrice = (symbol: string): number => {
    const priceData = prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
    if (priceData) return priceData.price;
    // Fallback para preços mock (ex: WHAI)
    return MOCK_TOKEN_PRICES[symbol.toUpperCase()] || 0;
  };

  // Sort assets by value (descending) - using consistent calculation
  const sortedAssets = [...assets].sort((a, b) => {
    const priceA = getPrice(a.symbol);
    const priceB = getPrice(b.symbol);
    
    // Use consistent calculation: amount × current_price for ALL assets including USDT
    const valueA = a.amount * priceA;
    const valueB = b.amount * priceB;
    
    console.log(`📊 AssetList sorting - ${a.symbol}: ${a.amount} × $${priceA} = $${valueA}, ${b.symbol}: ${b.amount} × $${priceB} = $${valueB}`);
    
    return valueB - valueA;
  });

  return (
    <div className="space-y-4" key={refreshKey}>
      {sortedAssets.map((asset, index) => {
        const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
        const change = priceData ? priceData.change24h || 0 : 0;
        // Use helper com fallback para mock
        const currentPrice = getPrice(asset.symbol);
        
        // Calculate available balance (excluding locked collateral)
        const availableBalance = collateralManagementService.getAvailableBalance(asset.symbol, asset.amount);
        const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
        
        // FIXED: Use consistent calculation for ALL assets including USDT
        const currentValue = asset.amount * currentPrice;
        const availableValue = availableBalance * currentPrice;
        
        console.log(`💰 AssetList item calculation - ${asset.symbol}: Total: ${asset.amount}, Available: ${availableBalance}, Locked: ${lockedAmount}, Price: $${currentPrice}, Value: $${currentValue}`);

        return (
          <AssetListItem
            key={`${asset.symbol}-${index}-${asset.amount.toFixed(4)}`}
            asset={asset}
            currentPrice={currentPrice}
            change={change}
            currentValue={availableValue}
            availableBalance={availableBalance}
            lockedAmount={lockedAmount}
          />
        );
      })}
    </div>
  );
};
