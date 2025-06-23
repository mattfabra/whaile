
import { useState, useEffect } from 'react';
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";

export const usePortfolioCalculations = () => {
  const { assets } = useWallet();
  const { prices } = useCryptoPrices();
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [availableValue, setAvailableValue] = useState(0);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Improved calculation for portfolio value and 24h change with collateral consideration
  useEffect(() => {
    if (Array.isArray(prices) && prices.length > 0) {
      console.log("🏦 Portfolio Value calculation - Recalculating with assets:", assets);
      
      let totalValue = 0;
      let totalAvailableValue = 0;
      let previousTotalValue = 0;
      
      // Filter out assets with zero or nearly zero balance first
      // Use a consistent threshold for dust calculation
      const DUST_THRESHOLD = 0.00001;
      const nonZeroAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
      
      // Log the filtered assets for debugging
      console.log("🏦 Portfolio Value - Assets used for calculation:", 
        nonZeroAssets.map(a => ({ symbol: a.symbol, amount: a.amount })));
      
      nonZeroAssets.forEach(asset => {
        const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
        if (priceData) {
          const currentPrice = priceData.price;
          // CONSISTENT CALCULATION: Use amount × current_price for ALL assets
          const assetValue = asset.amount * currentPrice;
          totalValue += assetValue;
          
          // Calculate available value (excluding locked collateral)
          const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
          const availableAmount = Math.max(0, asset.amount - lockedAmount);
          const availableAssetValue = availableAmount * currentPrice;
          totalAvailableValue += availableAssetValue;
          
          // Calculate previous value based on 24h change
          // Use change24h if available, otherwise assume no change
          const change24h = priceData.change24h || 0;
          const previousPrice = currentPrice / (1 + (change24h / 100));
          previousTotalValue += asset.amount * previousPrice;
          
          console.log(`🏦 Portfolio Value - ${asset.symbol}: ${asset.amount} × $${currentPrice} = $${assetValue} (locked: ${lockedAmount}, available: $${availableAssetValue})`);
        } else {
          console.log(`🏦 Portfolio Value - No price data for ${asset.symbol}, using stored value.`);
        }
      });
      
      const percentChange = previousTotalValue > 0
        ? ((totalValue - previousTotalValue) / previousTotalValue) * 100
        : 0;
        
      console.log("🏦 Portfolio Value calculation complete:", {
        nonZeroAssets: nonZeroAssets.length,
        totalValue,
        availableValue: totalAvailableValue,
        lockedValue: totalValue - totalAvailableValue,
        previousTotalValue,
        percentChange
      });
      
      setPortfolioValue(totalValue);
      setAvailableValue(totalAvailableValue);
      setPortfolioChange(percentChange);
    } else if (assets.length === 0) {
      console.log("🏦 Portfolio Value - No assets, resetting to 0");
      setPortfolioValue(0);
      setAvailableValue(0);
      setPortfolioChange(0);
    }
  }, [prices, assets, refreshTrigger]);

  return {
    portfolioValue,
    availableValue,
    portfolioChange,
    refreshTrigger,
    setRefreshTrigger
  };
};
