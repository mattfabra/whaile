import { describe, it, expect, vi } from 'vitest';
import { jupiterService } from '@/services/solana/jupiterService';

vi.mock('@/services/solana/rpc', () => ({ getSolanaRpcUrl: () => 'http://localhost:8080/rpc' }));

describe('manual swap selected mint identity', () => {
  it('uses exact selected mint and decimals despite colliding symbols', async () => {
    const input = { address: '22222222222222222222222222222222', symbol: 'USDC', name: 'Another token', decimals: 3 };
    const output = { address: '33333333333333333333333333333333', symbol: 'USDC', name: 'Different token', decimals: 2 };
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ inAmount: '1250', outAmount: '250', inputMint: input.address, outputMint: output.address, priceImpactPct: '0', routePlan: [] }) });
    vi.stubGlobal('fetch', fetcher);
    const quote = await jupiterService.getQuote('USDC', 'USDC', 1.25, 50, { inputToken: input, outputToken: output });
    const request = JSON.parse(fetcher.mock.calls[0][1].body);
    expect(request.params.inputMint).toBe(input.address);
    expect(request.params.outputMint).toBe(output.address);
    expect(request.params.amount).toBe('1250');
    expect(quote?.outputAmount).toBe(2.5);
    expect(jupiterService.getTokenMint('USDC')).toBe('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
    vi.unstubAllGlobals();
  });
});