import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { usePortfolioCalculations } from "@/components/portfolio/hooks/usePortfolioCalculations";
import { portfolioMarketChange } from "@/utils/portfolioMarketChange";

const state = vi.hoisted(() => ({ prices: [{ symbol: "SOL", price: 110, change24h: 10 }] as Array<{ symbol: string; price: number; change24h: number; mint?: string }> }));
vi.mock("@/contexts/WalletContext", () => ({ useWallet: () => ({ assets: [], stakingPositions: [], lendingPositions: [] }) }));
vi.mock("@/contexts/UnifiedWalletContext", () => ({ useUnifiedWallet: () => ({ walletAddress: "wallet-test" }) }));
vi.mock("@/services/crypto/priceHooks", () => ({ useCryptoPrices: () => ({ prices: state.prices, getPriceBySymbol: (symbol: string) => state.prices.find(p => p.symbol === symbol) }) }));
vi.mock("@/contexts/wallet/hooks/borrowing/collateralManagementService", () => ({ collateralManagementService: { getLockedAmount: () => 0 } }));
vi.mock("@/services/crypto/lending/calculations", () => ({ calculateAccumulatedInterest: () => 0 }));

const assets = [{ symbol: "SOL", name: "Solana", amount: 1, value: 110 }];

describe("portfolio valuation and market variation", () => {
  beforeEach(() => {
    localStorage.clear();
    state.prices = [{ symbol: "SOL", price: 110, change24h: 10 }];
  });
  it("returns a consistent absolute amount and percent to the Home", async () => {
    const { result } = renderHook(() => usePortfolioCalculations({ onchainAssets: assets, useOnchainOnly: true }));
    await waitFor(() => expect(result.current.isChangeReady).toBe(true));
    expect(result.current.previousPortfolioValue).toBeCloseTo(100);
    expect(result.current.portfolioValue).toBe(110);
    const change = portfolioMarketChange(result.current.portfolioValue, result.current.previousPortfolioValue, 5);
    expect(change?.amountBrl).toBeCloseTo(50);
    expect(change?.percent).toBeCloseTo(10);
  });
  it("does not count a new deposit as earned market profit", async () => {
    const { result } = renderHook(() => usePortfolioCalculations({ onchainAssets: [{ ...assets[0], amount: 2 }], useOnchainOnly: true }));
    await waitFor(() => expect(result.current.isChangeReady).toBe(true));
    expect(result.current.portfolioValue).toBe(220);
    expect(result.current.previousPortfolioValue).toBeCloseTo(200);
    expect(result.current.portfolioChange).toBeCloseTo(10);
  });
  it("computes variation over known assets when a secondary coin has no price", async () => {
    const { result } = renderHook(() => usePortfolioCalculations({
      onchainAssets: [...assets, { symbol: "UNKNOWN", name: "Unknown", amount: 1, value: 0 }], useOnchainOnly: true,
    }));
    await waitFor(() => expect(result.current.isChangeReady).toBe(true));
    expect(result.current.portfolioValue).toBe(110);
    expect(result.current.portfolioChange).toBeCloseTo(10);
  });
  it("ignores a priced coin without 24h history instead of blocking the variation", async () => {
    state.prices = [...state.prices, { symbol: "NEW", price: 50, change24h: undefined as unknown as number }];
    const { result } = renderHook(() => usePortfolioCalculations({
      onchainAssets: [...assets, { symbol: "NEW", name: "New", amount: 1, value: 50 }], useOnchainOnly: true,
    }));
    await waitFor(() => expect(result.current.isChangeReady).toBe(true));
    expect(result.current.portfolioValue).toBe(160);
    expect(result.current.changeCurrentValue).toBe(110);
    const change = portfolioMarketChange(result.current.changeCurrentValue, result.current.previousPortfolioValue, 5);
    expect(change?.amountBrl).toBeCloseTo(50);
    expect(change?.percent).toBeCloseTo(10);
  });
  it("does not show definitive variation while positions are loading", async () => {
    const { result } = renderHook(() => usePortfolioCalculations({
      onchainAssets: assets, useOnchainOnly: true, extraPositionsChangeReady: false,
    }));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    expect(result.current.isChangeReady).toBe(false);
  });
  it("keeps internal reallocations neutral once balances and positions agree", async () => {
    const { result } = renderHook(() => usePortfolioCalculations({
      onchainAssets: [{ ...assets[0], amount: 0.5 }], useOnchainOnly: true,
      extraPositionsUsd: 55, extraPositionsPrevUsd: 50,
    }));
    await waitFor(() => expect(result.current.isChangeReady).toBe(true));
    expect(result.current.portfolioValue).toBe(110);
    expect(result.current.previousPortfolioValue).toBeCloseTo(100);
    expect(result.current.portfolioChange).toBeCloseTo(10);
  });
  it('includes the full SPCXx and SNDKx quantities by mint, ignoring same-symbol foreign quotes', async () => {
    const spacex = 'Xs3oZwbHvqis4NYcf4YKWmEia2eC84wSiVrcYcTqpH8';
    const sandisk = 'Xswbpc8UqU6e1j9QZEWCjBMjyvz4twqD7PCy6j2e7jj';
    state.prices = [{ symbol: 'SPCXx', mint: 'foreign', price: 1, change24h: 0 }, { symbol: 'SPCXx', mint: spacex, price: 100, change24h: 0 }, { symbol: 'SNDKx', mint: sandisk, price: 80, change24h: 0 }];
    const onchain = [{ symbol: 'SPCXx', name: 'SpaceX', address: spacex, amount: 12.345678, value: 0 }, { symbol: 'SNDKx', name: 'SanDisk', address: sandisk, amount: 2.5, value: 0 }];
    const { result } = renderHook(() => usePortfolioCalculations({ onchainAssets: onchain, useOnchainOnly: true }));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    expect(result.current.portfolioValue).toBeCloseTo(1434.5678);
  });
});