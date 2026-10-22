// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { PublicKey } from '@solana/web3.js';
import { JLP_IDENTITY as I, jlpAssetsFromAccounts } from '../../../supabase/functions/_shared/alfred/kaminoJlpSnapshot';
const wallet = '11111111111111111111111111111111';
const pk = (b: Buffer, offset: number, key: string) => b.set(new PublicKey(key).toBytes(), offset);
const accounts = () => {
  const reserve = Buffer.alloc(8624), obligation = Buffer.alloc(3344);
  reserve.set([43,242,204,202,26,247,59,127]); pk(reserve, 32, I.market); pk(reserve, 128, I.mint);
  reserve.writeBigUInt64LE(6n, 272); reserve.writeBigUInt64LE(12000000n, 224); reserve.writeBigUInt64LE(10000000n, 2592);
  obligation.set([168,206,141,106,88,76,172,167]); obligation.writeBigUInt64LE(2n, 8); pk(obligation, 32, I.market); pk(obligation, 64, wallet); pk(obligation, 96, I.reserve); obligation.writeBigUInt64LE(2000000n, 128);
  return { reserve, obligation };
};
describe('server JLP supply-only valuation', () => {
  it('matches client reserve exchange-rate valuation', () => { const { obligation, reserve } = accounts(); expect(jlpAssetsFromAccounts(obligation, reserve, wallet)).toBe(2400000n); });
  it('returns zero only for truly absent obligation', () => { expect(jlpAssetsFromAccounts(null, accounts().reserve, wallet)).toBe(0n); });
  it('rejects main-market collateral instead of merging products', () => { const { obligation, reserve } = accounts(); pk(obligation, 32, wallet); expect(() => jlpAssetsFromAccounts(obligation, reserve, wallet)).toThrow(); });
  it('rejects nonzero debt flags', () => { const { obligation, reserve } = accounts(); obligation[2287] = 1; expect(() => jlpAssetsFromAccounts(obligation, reserve, wallet)).toThrow('debt'); });
  it.each([0, 1, 2, 3, 4])('rejects nonzero debt in borrow slot %i', i => { const { obligation, reserve } = accounts(); obligation.writeBigUInt64LE(1n, 1296 + i * 200); expect(() => jlpAssetsFromAccounts(obligation, reserve, wallet)).toThrow('debt'); });
  it('rejects truncated reserves', () => { const { obligation, reserve } = accounts(); expect(() => jlpAssetsFromAccounts(obligation, reserve.subarray(0, 2600), wallet)).toThrow(); });
  it('rejects wrong discriminators', () => { const { obligation, reserve } = accounts(); obligation[0] = 0; expect(() => jlpAssetsFromAccounts(obligation, reserve, wallet)).toThrow(); });
  it('does not assume one share per USDC when supply is zero', () => { const { obligation, reserve } = accounts(); reserve.writeBigUInt64LE(0n, 2592); expect(() => jlpAssetsFromAccounts(obligation, reserve, wallet)).toThrow(); });
});