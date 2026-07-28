
import { useState, useEffect, useMemo } from 'react';
import { useWallet } from "@/contexts/WalletContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { calculateAccumulatedInterest } from "@/services/crypto/lending/calculations";
import {
  readPortfolioCache,
  writePortfolioCache,
  clearPortfolioCache,
} from "@/utils/portfolioCache";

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
  assetsReady?: boolean;
  extraPositionsReady?: boolean;
}

export const usePortfolioCalculations = (options: UsePortfolioCalculationsOptions = {}) => {
  const { onchainAssets, useOnchainOnly = false, extraPositionsUsd = 0, assetsReady = true, extraPositionsReady = true } = options;
  const { assets: localAssets, stakingPositions, lendingPositions } = useWallet();
  const { walletAddress } = useUnifiedWallet();
  const { prices, getPriceBySymbol } = useCryptoPrices();

  // Optimistic seed from sessionStorage — UI only. If a cache entry for this
  // wallet exists (< 5 min old), render its number immediately so navigating
  // back to Home doesn't show a skeleton. The fresh value overrides it as
  // soon as all downstream hooks are ready.
  const seed = useMemo(() => readPortfolioCache(walletAddress), [walletAddress]);
  const [portfolioValue, setPortfolioValue] = useState<number | null>(seed?.portfolioValue ?? null);
  const [availableValue, setAvailableValue] = useState<number | null>(seed?.availableValue ?? null);
  const [portfolioChange, setPortfolioChange] = useState(seed?.portfolioChange ?? 0);
  const [isReady, setIsReady] = useState<boolean>(!!seed);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Invalidate the optimistic cache the moment a real transaction happens.
  // Fresh recompute takes over from that point.
  useEffect(() => {
    const drop = () => {
      if (walletAddress) clearPortfolioCache(walletAddress);
    };
    const events = ['transaction-complete', 'swap-completed', 'dex-swap-success', 'portfolio-updated'];
    events.forEach((e) => window.addEventListener(e, drop));
    return () => events.forEach((e) => window.removeEventListener(e, drop));
  }, [walletAddress]);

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
    // Don't flash back to skeleton if we already have a value (fresh or cached).
    const hasExisting = portfolioValue !== null;
    if (!assetsReady || !extraPositionsReady) {
      if (!hasExisting) setIsReady(false);
      return;
    }

    if (!Array.isArray(prices) || prices.length === 0) {
      if (!hasExisting) setIsReady(false);
      return;
    }

    let totalValue = 0;
    let totalAvailableValue = 0;
    let previousTotalValue = 0;
    let missingPrice = false;

    const nonZeroAssets = assets.filter(asset => asset.amount > 0);

    nonZeroAssets.forEach(asset => {
      const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
      const currentPrice = getRealPrice(asset.symbol);

      if (currentPrice === undefined) {
        // Real price still loading for this asset → mark not ready and skip.
        missingPrice = true;
        return;
      }

      const assetValue = asset.amount * currentPrice;
      totalValue += assetValue;

      const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
      const availableAmount = Math.max(0, asset.amount - lockedAmount);
      totalAvailableValue += availableAmount * currentPrice;

      const change24h = priceData?.change24h || 0;
      const previousPrice = currentPrice / (1 + (change24h / 100));
      previousTotalValue += asset.amount * previousPrice;
    });

    if (!useOnchainOnly && stakingPositions && stakingPositions.length > 0) {
      stakingPositions.forEach(position => {
        const priceData = prices.find(p => p.symbol.toUpperCase() === position.asset.toUpperCase());
        const currentPrice = getRealPrice(position.asset);
        if (currentPrice === undefined) {
          missingPrice = true;
          return;
        }
        totalValue += position.amount * currentPrice;
        if (priceData) {
          const change24h = priceData.change24h || 0;
          const previousPrice = currentPrice / (1 + (change24h / 100));
          previousTotalValue += position.amount * previousPrice;
        }
      });
    }

    if (!useOnchainOnly && lendingPositions && lendingPositions.length > 0) {
      lendingPositions.forEach(position => {
        if (!position.asset) return;
        const priceData = prices.find(p => p.symbol.toUpperCase() === position.asset.toUpperCase());
        const currentPrice = getRealPrice(position.asset);
        if (currentPrice === undefined) {
          missingPrice = true;
          return;
        }
        const currentInterest = calculateAccumulatedInterest(position);
        const totalPositionAmount = position.amount + currentInterest;
        totalValue += totalPositionAmount * currentPrice;
        if (priceData) {
          const change24h = priceData.change24h || 0;
          const previousPrice = currentPrice / (1 + (change24h / 100));
          previousTotalValue += totalPositionAmount * previousPrice;
        }
      });
    }

    if (missingPrice) {
      // Wait for the remaining real prices before publishing a value.
      setIsReady(false);
      return;
    }

    const percentChange = previousTotalValue > 0
      ? ((totalValue - previousTotalValue) / previousTotalValue) * 100
      : 0;

    const finalTotal = totalValue + (extraPositionsUsd || 0);
    const finalAvailable = totalAvailableValue + (extraPositionsUsd || 0);

    setPortfolioValue(finalTotal);
    setAvailableValue(finalAvailable);
    setPortfolioChange(percentChange);
    setIsReady(true);

    // Persist fresh value for optimistic seeding on next mount.
    if (walletAddress) {
      writePortfolioCache(walletAddress, {
        portfolioValue: finalTotal,
        availableValue: finalAvailable,
        portfolioChange: percentChange,
        extraPositionsUsd: extraPositionsUsd || 0,
        savedAt: Date.now(),
      });
    }
  }, [prices, assets, stakingPositions, lendingPositions, refreshTrigger, useOnchainOnly, extraPositionsUsd, assetsReady, extraPositionsReady, walletAddress]);

  return {
    // Numeric fallbacks for existing consumers that expect a number.
    // New consumers should check `isReady` and render a skeleton while false.
    portfolioValue: portfolioValue ?? 0,
    availableValue: availableValue ?? 0,
    portfolioChange,
    isReady,
    refreshTrigger,
    setRefreshTrigger,
  };
};
