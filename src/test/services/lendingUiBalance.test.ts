import { describe, expect, it } from 'vitest';
import { lendingUiBalance } from '@/lib/lending/lendingUiBalance';
describe('Lending UI balance validation', () => {
  it('disables confirmation and flags insufficient token balance', () => {
    expect(lendingUiBalance(11, 10)).toEqual({ insufficient: true, disabled: true });
  });
  it('enables an amount exactly covered by the token balance without changing buffers', () => {
    expect(lendingUiBalance(10, 10)).toEqual({ insufficient: false, disabled: false });
  });
  it('fails closed for unavailable balances without claiming insufficient funds', () => {
    expect(lendingUiBalance(10, null)).toEqual({ insufficient: false, disabled: true });
    expect(lendingUiBalance(10, 20, true).disabled).toBe(true);
  });
  it('rejects zero, negative and non-finite amounts', () => {
    for (const amount of [0, -1, NaN, Infinity]) expect(lendingUiBalance(amount, 100).disabled).toBe(true);
  });
});