import { describe, it, expect } from 'vitest';
import { reconstructJupiterBasis, readJupiterBasis, type BasisTransaction } from '../../../supabase/functions/_shared/alfred/jupiterLendingBasis';
const wallet = 'owner';
const receipt = '9BEcn9aPEmhSPbPQeFGjidRiEKki46fVQDyPpSQXPA2D';
const usdc = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const at = Date.parse('2026-11-01T00:00:00Z') / 1000;
const balance = (mint: string, amount: string, owner = wallet) => ({ owner, mint, uiTokenAmount: { amount, decimals: 6 } });
const tx = (slot: number, before: string, after: string, cashBefore: string, cashAfter: string): BasisTransaction => ({ slot, blockTime: at, meta: { err: null, preTokenBalances: [balance(receipt, before), balance(usdc, cashBefore)], postTokenBalances: [balance(receipt, after), balance(usdc, cashAfter)] } });
const deposit = tx(1, '0', '2000000000', '3000000000', '1000000000');
const now = at * 1000 + 28 * 86400000;
describe('verified Jupiter lending basis', () => {
  it('derives R$ equivalent from 2000 USDC principal and 100 USDC actual gain, not an APY projection', () => {
    const result = reconstructJupiterBasis(wallet, '2000000000', '2100000000', [deposit], now);
    expect(result).toEqual({ principal: 2000, earningsAmount: 100, daysActive: 28, firstDepositAt: '2026-11-01T00:00:00.000Z' });
    expect((result.earningsAmount ?? 0) * 5).toBe(500);
  });
  it('reduces principal proportionally to shares burned, never subtracting yield as principal', () => {
    const withdrawal = tx(2, '2000000000', '1000000000', '1000000000', '2050000000');
    expect(reconstructJupiterBasis(wallet, '1000000000', '1050000000', [withdrawal, deposit], now)).toMatchObject({ principal: 1000, earningsAmount: 50, daysActive: 28 });
  });
  it('resets the deposit date only after a full close and new confirmed deposit', () => {
    const close = tx(2, '2000000000', '0', '1000000000', '3100000000');
    const reopen = { ...tx(3, '0', '100000000', '3100000000', '3000000000'), blockTime: at + 86400 };
    expect(reconstructJupiterBasis(wallet, '100000000', '101000000', [deposit, close, reopen], now)).toMatchObject({ principal: 100, earningsAmount: 1, daysActive: 27 });
  });
  it('does not manufacture zero earnings or a deposit date for external receipt transfers', () => {
    expect(reconstructJupiterBasis(wallet, '2100000000', '2200000000', [deposit], now).principal).toBeNull();
    expect(reconstructJupiterBasis(wallet, '2000000000', '2100000000', [null], now).earningsAmount).toBeNull();
  });
  it('rejects owner mismatches, failed transactions and missing continuity', () => {
    expect(reconstructJupiterBasis('other', '2000000000', '2100000000', [deposit], now).principal).toBeNull();
    expect(reconstructJupiterBasis(wallet, '2000000000', '2100000000', [{ ...deposit, meta: { ...deposit.meta, err: 'failed' } }], now).principal).toBeNull();
    expect(reconstructJupiterBasis(wallet, '1000000000', '1050000000', [tx(2, '2000000000', '1000000000', '0', '1050000000')], now).principal).toBeNull();
  });
  it('preserves actual losses instead of clamping earnings to zero', () => {
    expect(reconstructJupiterBasis(wallet, '2000000000', '1900000000', [deposit], now).earningsAmount).toBe(-100);
  });
  it('deduplicates persisted signatures and makes read failures unavailable', async () => {
    let readCount = 0;
    const basis = await readJupiterBasis(wallet, '2000000000', '2100000000', async () => [{ tx_hash: 'sig' }, { tx_hash: 'sig' }], async signatures => { readCount = signatures.length; return [deposit]; });
    expect(readCount).toBe(1); expect(basis.principal).toBe(2000);
    expect((await readJupiterBasis(wallet, '2000000000', '2100000000', async () => null, async () => [deposit])).principal).toBeNull();
  });
});