import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { usePortfolioCalculations } from "@/components/portfolio/hooks/usePortfolioCalculations";
import { portfolioMarketChange } from "@/utils/portfolioMarketChange";

const state = vi.hoisted(() => ({ prices: [{ symbol: "SOL", price: 110, change24h: 10 }] }));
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
  it("values a mint using its own USD price, never a colliding symbol", async () => {
    const { result } = renderHook(() => usePortfolioCalculations({ onchainAssets: [
      { symbol: 'SOL', name: 'Different mint', address: 'another-mint', priceUsd: 2.5, marketChange24h: 0, amount: 3, value: 7.5 },
    ], useOnchainOnly: true }));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    expect(result.current.portfolioValue).toBe(7.5);
    expect(result.current.previousPortfolioValue).toBe(7.5);
  });
  it("does not borrow a symbol price for a mint with unavailable pricing", async () => {
    const { result } = renderHook(() => usePortfolioCalculations({ onchainAssets: [
      { symbol: 'SOL', name: 'Unpriced mint', address: 'another-mint', priceUsd: undefined, amount: 3, value: 0 },
    ], useOnchainOnly: true }));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    expect(result.current.portfolioValue).toBe(0);
    expect(result.current.isChangeReady).toBe(false);
  });
  it("suppresses variation but still shows priced assets when a price is missing", async () => {
    const { result } = renderHook(() => usePortfolioCalculations({
      onchainAssets: [...assets, { symbol: "UNKNOWN", name: "Unknown", amount: 1, value: 0 }], useOnchainOnly: true,
    }));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    expect(result.current.portfolioValue).toBe(110);
    expect(result.current.isChangeReady).toBe(false);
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
});