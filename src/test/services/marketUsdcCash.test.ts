import { describe, expect, it, vi } from 'vitest';
import { USDC_MINT, parseUsdcBalance, readUsdcCash, usdcCashValueBrl } from '../../../supabase/functions/price-monitor/usdcCash';
const wallet = 'So11111111111111111111111111111111111111112';
const account = (amount: string, mint = USDC_MINT, owner = wallet, state = 'initialized') => ({ account: { owner: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', data: { parsed: { info: { mint, owner, state, tokenAmount: { amount, decimals: 6 } } } } } });
describe('Market alert USDC balance', () => {
  it('sums actual canonical accounts to 90 USDC, converted to R$ 450 at observed prices', () => {
    const amount = parseUsdcBalance({ result: { value: [account('50000000'), account('40000000')] } }, wallet);
    expect(amount).toBe(90);
    expect(usdcCashValueBrl(amount, 1, 5)).toBe(450);
  });
  it('never substitutes 1 USD or a default FX rate for unavailable observed prices', () => {
    expect(usdcCashValueBrl(90, undefined, 5)).toBeNull();
    expect(usdcCashValueBrl(90, 1, null)).toBeNull();
    expect(usdcCashValueBrl(null, 1, 5)).toBeNull();
  });
  it('distinguishes an empty successful account read from failure', () => {
    expect(parseUsdcBalance({ result: { value: [] } }, wallet)).toBe(0);
    expect(parseUsdcBalance({ error: { code: 429 } }, wallet)).toBeNull();
    expect(parseUsdcBalance({}, wallet)).toBeNull();
  });
  it('rejects a spoofed mint, wrong owner, frozen funds or malformed decimals', () => {
    for (const entry of [account('1000000', 'fake'), account('1000000', USDC_MINT, 'wrong'), account('1000000', USDC_MINT, wallet, 'frozen'), account('NaN')]) {
      expect(parseUsdcBalance({ result: { value: [entry] } }, wallet)).toBeNull();
    }
  });
  it('uses the canonical mint and confirmed read without invoking a transaction', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ result: { value: [account('90000000')] } }) });
    expect(await readUsdcCash(wallet, 'https://rpc.example.test', fetcher)).toBe(90);
    const request = JSON.parse(fetcher.mock.calls[0][1].body);
    expect(request.method).toBe('getTokenAccountsByOwner');
    expect(request.params).toEqual([wallet, { mint: USDC_MINT }, { encoding: 'jsonParsed', commitment: 'confirmed' }]);
  });
  it('fails closed when RPC fails or wallet identity is invalid', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('unavailable'));
    expect(await readUsdcCash(wallet, 'https://rpc.example.test', fetcher)).toBeNull();
    fetcher.mockClear();
    expect(await readUsdcCash('invalid', 'https://rpc.example.test', fetcher)).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });
});