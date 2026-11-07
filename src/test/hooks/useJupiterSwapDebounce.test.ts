import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useJupiterSwap } from '@/hooks/useJupiterSwap';

const service = vi.hoisted(() => ({ getQuote: vi.fn(async () => null), loadTokenList: vi.fn(async () => []) }));
vi.mock('@/services/solana/jupiterService', () => ({ jupiterService: service }));
vi.mock('@/contexts/UnifiedWalletContext', () => ({ useUnifiedWallet: () => ({ address: null }) }));
vi.mock('@/hooks/useSolanaSign', () => ({ useSolanaSign: () => ({ signVersionedTx: vi.fn(), validateSignReady: vi.fn() }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });
describe('Screen quote debounce', () => {
  it('requests only the final amount and token after rapid edits and selections', async () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useJupiterSwap());
    act(() => {
      result.current.fetchQuote('USDC', 'SOL', 1);
      result.current.fetchQuote('USDC', 'SOL', 10);
      result.current.fetchQuote('USDC', 'wNEAR', 100);
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(499); });
    expect(service.getQuote).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(service.getQuote).toHaveBeenCalledTimes(1);
    expect(service.getQuote).toHaveBeenCalledWith('USDC', 'wNEAR', 100);
    unmount();
  });
});