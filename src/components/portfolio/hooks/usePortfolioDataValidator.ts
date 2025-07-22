
import { useEffect } from "react";

interface ValidationParams {
  assets: any[];
  portfolioValue: number;
  stakingPositions: any[];
  lendingPositions: any[];
  prices: any[];
}

export function usePortfolioDataValidator({
  assets,
  portfolioValue,
  stakingPositions,
  lendingPositions,
  prices
}: ValidationParams) {
  
  useEffect(() => {
    const validationResults = {
      assetsValid: Array.isArray(assets) && assets.length >= 0,
      portfolioValueValid: typeof portfolioValue === 'number' && portfolioValue >= 0,
      stakingValid: Array.isArray(stakingPositions),
      lendingValid: Array.isArray(lendingPositions),
      pricesValid: Array.isArray(prices) && prices.length > 0,
    };

    const isValid = Object.values(validationResults).every(Boolean);
    
    console.log("🔍 Portfolio data validation:", {
      ...validationResults,
      overall: isValid ? "✅ VALID" : "❌ INVALID",
      portfolioValue,
      assetsCount: assets.length,
      pricesCount: prices.length
    });

    if (!isValid) {
      console.warn("⚠️ Portfolio data validation failed:", validationResults);
    }

    // Validate individual assets
    if (assets.length > 0) {
      const invalidAssets = assets.filter(asset => 
        !asset.symbol || 
        typeof asset.amount !== 'number' || 
        asset.amount < 0
      );
      
      if (invalidAssets.length > 0) {
        console.warn("⚠️ Invalid assets found:", invalidAssets);
      }
    }

    // Validate price data
    if (prices.length === 0) {
      console.warn("⚠️ No price data available - chart may not display correctly");
    }

  }, [assets, portfolioValue, stakingPositions, lendingPositions, prices]);
}
