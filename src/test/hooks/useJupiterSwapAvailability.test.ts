import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useJupiterSwap } from '@/hooks/useJupiterSwap';

const service = vi.hoisted(() => ({ getQuote: vi.fn(), loadTokenList: vi.fn(async () => [{ symbol: 'USDC' }]) }));
vi.mock('@/services/solana/jupiterService', () => ({ jupiterService: service }));
vi.mock('@/contexts/UnifiedWalletContext', () => ({ useUnifiedWallet: () => ({ address: null }) }));
vi.mock('@/hooks/useSolanaSign', () => ({ useSolanaSign: () => ({ signVersionedTx: vi.fn(), validateSignReady: vi.fn() }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('lodash/debounce', () => ({ default: (fn: (...args: unknown[]) => unknown) => fn }));

afterEach(() => vi.clearAllMocks());
describe('Unavailable Jupiter routes', () => {
  it('handles throttling without a quote or an executable swap', async () => {
    service.getQuote.mockRejectedValue(new Error('[API Gateway] Too many requests (429)'));
    const { result } = renderHook(() => useJupiterSwap());
    act(() => result.current.fetchQuote('USDC', 'SOL', 1));
    await waitFor(() => expect(result.current.isLoadingQuote).toBe(false));
    expect(result.current.quote).toBeNull();
    expect(result.current.quoteError).toBeTruthy();
    await expect(result.current.executeSwap()).resolves.toMatchObject({ success: false });
  });
  it.each(['AAVE', 'LINK'])('does not fabricate a %s swap quote when Jupiter rejects its mint', async (symbol) => {
    service.getQuote.mockRejectedValue(new Error(`Token ${symbol} not tradable (TOKEN_NOT_TRADABLE)`));
    const { result } = renderHook(() => useJupiterSwap());
    act(() => result.current.fetchQuote('USDC', symbol, 1));
    await waitFor(() => expect(result.current.isLoadingQuote).toBe(false));
    expect(service.getQuote).toHaveBeenCalledWith('USDC', symbol, 1);
    expect(result.current.quote).toBeNull();
    expect(result.current.quoteError).toBeTruthy();
    await expect(result.current.executeSwap()).resolves.toMatchObject({ success: false });
  });
});