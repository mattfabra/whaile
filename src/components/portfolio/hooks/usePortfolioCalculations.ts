
import { useState, useEffect, useMemo } from 'react';
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { calculateAccumulatedInterest } from "@/services/crypto/lending/calculations";
import { MOCK_TOKEN_PRICES } from "@/config/knownTokens";
import { Asset } from "@/types/wallet";

interface UsePortfolioCalculationsOptions {
  onchainAssets?: Asset[];
  useOnchainOnly?: boolean;
  /**
   * Extra USD value to add to the portfolio total (e.g. liquidity + farming positions).
   * These are NOT subtracted from the portfolio — they represent assets the user still owns
   * but that aren't visible as fungible balances in their wallet.
   */
  extraPositionsUsd?: number;
}

export const usePortfolioCalculations = (options: UsePortfolioCalculationsOptions = {}) => {
  const { onchainAssets, useOnchainOnly = false, extraPositionsUsd = 0 } = options;
  const { assets: localAssets, stakingPositions, lendingPositions } = useWallet();
  const { prices, getPriceBySymbol } = useCryptoPrices();
  const [portfolioValue, setPortfolioValue] = useState<number | null>(null);
  const [availableValue, setAvailableValue] = useState<number | null>(null);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Usar assets on-chain quando disponíveis, senão local — memoizar para deps estáveis
  const assets = useMemo(
    () => (useOnchainOnly && onchainAssets ? onchainAssets : (onchainAssets || localAssets)),
    [useOnchainOnly, onchainAssets, localAssets],
  );

  // Retorna preço real ou undefined — SEM fallback para MOCK.
  // Fallback mock inflava o Portfolio Value no primeiro render e depois "caía"
  // ao chegarem os preços reais. Preferimos esperar (isReady=false) a mostrar
  // um número errado.
  const getRealPrice = (symbol: string): number | undefined => {
    const priceData = getPriceBySymbol(symbol);
    return priceData?.price;
  };

  // Enhanced calculation for portfolio value including staking and lending positions
  useEffect(() => {
    if (Array.isArray(prices) && prices.length > 0) {
      console.log("🏦 Portfolio Value calculation - Recalculating with assets:", assets);
      console.log("🏦 Portfolio Value calculation - Including staking positions:", stakingPositions?.length || 0);
      console.log("🏦 Portfolio Value calculation - Including lending positions:", lendingPositions?.length || 0);
      
      let totalValue = 0;
      let totalAvailableValue = 0;
      let previousTotalValue = 0;
      
      // Include ANY non-zero balance — never hide a real on-chain asset
      const nonZeroAssets = assets.filter(asset => asset.amount > 0);
      
      console.log("🏦 Portfolio Value - Assets used for calculation:", 
        nonZeroAssets.map(a => ({ symbol: a.symbol, amount: a.amount })));
      
      // Calculate value from available assets
      nonZeroAssets.forEach(asset => {
        const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
        // Usar helper com fallback para preços mock
        const currentPrice = getPrice(asset.symbol);
        
        if (currentPrice > 0) {
          const assetValue = asset.amount * currentPrice;
          totalValue += assetValue;
          
          // Calculate available value (excluding locked collateral)
          const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
          const availableAmount = Math.max(0, asset.amount - lockedAmount);
          const availableAssetValue = availableAmount * currentPrice;
          totalAvailableValue += availableAssetValue;
          
          // Calculate previous value based on 24h change
          const change24h = priceData?.change24h || 0;
          const previousPrice = currentPrice / (1 + (change24h / 100));
          previousTotalValue += asset.amount * previousPrice;
          
          console.log(`🏦 Portfolio Value - ${asset.symbol}: ${asset.amount} × $${currentPrice} = $${assetValue} (locked: ${lockedAmount}, available: $${availableAssetValue})`);
        }
      });

      // Calculate staking value (apenas se não estiver em modo on-chain puro)
      let stakingValue = 0;
      if (!useOnchainOnly && stakingPositions && stakingPositions.length > 0) {
        stakingPositions.forEach(position => {
          const priceData = prices.find(p => p.symbol.toUpperCase() === position.asset.toUpperCase());
          const currentPrice = getPrice(position.asset);
          const positionValue = position.amount * currentPrice;
          stakingValue += positionValue;
          totalValue += positionValue;
          
          // Calculate previous value for staking positions
          if (priceData) {
            const change24h = priceData.change24h || 0;
            const previousPrice = currentPrice / (1 + (change24h / 100));
            previousTotalValue += position.amount * previousPrice;
          }
          
          console.log(`🏦 Portfolio Value - Staking ${position.asset}: ${position.amount} × $${currentPrice} = $${positionValue}`);
        });
      }

      // Calculate lending value (principal + accrued interest) - apenas se não estiver em modo on-chain puro
      let lendingValue = 0;
      if (!useOnchainOnly && lendingPositions && lendingPositions.length > 0) {
        lendingPositions.forEach(position => {
          // Skip positions with invalid asset data
          if (!position.asset) {
            console.warn("⚠️ [PORTFOLIO] Skipping lending position with undefined asset:", position);
            return;
          }
          
          const priceData = prices.find(p => p.symbol.toUpperCase() === position.asset.toUpperCase());
          const currentPrice = getPrice(position.asset);
          
          // Calculate current interest for this position
          const currentInterest = calculateAccumulatedInterest(position);
          const totalPositionAmount = position.amount + currentInterest;
          const positionValue = totalPositionAmount * currentPrice;
          lendingValue += positionValue;
          totalValue += positionValue;
          
          // Calculate previous value for lending positions
          if (priceData) {
            const change24h = priceData.change24h || 0;
            const previousPrice = currentPrice / (1 + (change24h / 100));
            previousTotalValue += totalPositionAmount * previousPrice;
          }
          
          console.log(`🏦 Portfolio Value - Lending ${position.asset}: ${totalPositionAmount} × $${currentPrice} = $${positionValue}`);
        });
      }
      
      const percentChange = previousTotalValue > 0
        ? ((totalValue - previousTotalValue) / previousTotalValue) * 100
        : 0;
        
      console.log("🏦 Portfolio Value calculation complete:", {
        nonZeroAssets: nonZeroAssets.length,
        stakingPositions: stakingPositions?.length || 0,
        lendingPositions: lendingPositions?.length || 0,
        totalValue,
        stakingValue,
        lendingValue,
        availableValue: totalAvailableValue,
        lockedValue: totalValue - totalAvailableValue,
        previousTotalValue,
        percentChange
      });
      
      // Add extra positions (liquidity + farming) — these are assets the user owns
      // but don't show as fungible balances. NEVER subtract.
      const finalTotal = totalValue + (extraPositionsUsd || 0);
      const finalAvailable = totalAvailableValue + (extraPositionsUsd || 0);

      setPortfolioValue(finalTotal);
      setAvailableValue(finalAvailable);
      setPortfolioChange(percentChange);
    } else if (assets.length === 0 && (!stakingPositions || stakingPositions.length === 0) && (!lendingPositions || lendingPositions.length === 0)) {
      console.log("🏦 Portfolio Value - No assets, staking, or lending positions, resetting to 0");
      setPortfolioValue(extraPositionsUsd || 0);
      setAvailableValue(extraPositionsUsd || 0);
      setPortfolioChange(0);
    }
  }, [prices, assets, stakingPositions, lendingPositions, refreshTrigger, useOnchainOnly, extraPositionsUsd]);

  return {
    portfolioValue,
    availableValue,
    portfolioChange,
    refreshTrigger,
    setRefreshTrigger
  };
};
