
import React from "react";
import { Asset } from "@/types/wallet";
import { AssetListItem } from "./AssetListItem";
import { CryptoPrice } from "@/services/crypto/types";
import { DUST_THRESHOLD } from "@/constants/wallet";

interface AssetListProps {
  assets: Asset[];
  prices: CryptoPrice[];
}

export const AssetList = ({ assets, prices }: AssetListProps) => {
  // CRITICAL FIX: Additional safeguard to filter out any zero or dust balance assets
  // that might have slipped through earlier filters
  const displayableAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
  
  if (displayableAssets.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-4">
        No assets in your portfolio
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {displayableAssets.map((asset, index) => {
        const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
        const change = priceData ? priceData.change24h || 0 : 0;
        const currentPrice = priceData ? priceData.price : 0;
        const currentValue = asset.symbol.toUpperCase() === "USDT" ? 
          asset.amount : 
          asset.amount * currentPrice;

        return (
          <AssetListItem
            key={`${asset.symbol}-${index}`}
            asset={asset}
            currentPrice={currentPrice}
            change={change}
            currentValue={currentValue}
          />
        );
      })}
    </div>
  );
};
