import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { WalletProvider, useWallet } from '@/contexts/WalletContext';
import { ReactNode } from 'react';

// Mock Supabase
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: 'test-user' } },
        error: null,
      }),
    },
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockResolvedValue({ data: [], error: null }),
  },
}));

describe('Wallet Integration Tests', () => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <WalletProvider>{children}</WalletProvider>
  );

  it('should initialize wallet with default values', () => {
    const { result } = renderHook(() => useWallet(), { wrapper });

    expect(result.current.balance).toBeDefined();
    expect(result.current.assets).toEqual([]);
    expect(result.current.stakingPositions).toEqual([]);
  });

  it('should add funds to wallet', () => {
    const { result } = renderHook(() => useWallet(), { wrapper });

    act(() => {
      result.current.addFunds(1000);
    });

    expect(result.current.balance).toBeGreaterThan(0);
  });

  it('should buy asset correctly', () => {
    const { result } = renderHook(() => useWallet(), { wrapper });

    // Add funds first
    act(() => {
      result.current.addFunds(10000);
    });

    const initialBalance = result.current.balance;

    // Buy asset
    act(() => {
      result.current.buyAsset('BTC', 'Bitcoin', 0.1, 50000);
    });

    // Check if asset was added
    expect(result.current.assets.length).toBeGreaterThan(0);
    expect(result.current.assets[0].symbol).toBe('BTC');
    
    // Check if balance decreased
    expect(result.current.balance).toBeLessThan(initialBalance);
  });

  it('should create staking position', () => {
    const { result } = renderHook(() => useWallet(), { wrapper });

    // Add funds and buy asset
    act(() => {
      result.current.addFunds(10000);
      result.current.buyAsset('ETH', 'Ethereum', 1, 2000);
    });

    // Create staking position
    act(() => {
      result.current.createStakingPosition('ETH', 0.5, 5);
    });

    expect(result.current.stakingPositions.length).toBeGreaterThan(0);
    expect(result.current.stakingPositions[0].asset).toBe('ETH');
  });
});
