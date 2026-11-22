import { beforeEach, describe, expect, it, vi } from 'vitest';
const mock = vi.hoisted(() => ({ query: vi.fn(), tx: vi.fn(), filters: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  const chain = { select: () => chain, eq: (...args: unknown[]) => { mock.filters(...args); return chain; }, gte: () => chain, order: () => chain, range: mock.query };
  return chain;
} } }));
vi.mock('@/services/solana/rpc', () => ({ getSolanaConnection: () => ({ getParsedTransaction: mock.tx }) }));
import { readInternalSwaps } from '@/services/alfred/portfolioInternalSwaps';
const ledger = { startedAt: '2026-11-22T01:00:00Z', lots: {}, processed: [] };
const row = { tx_hash: 'confirmed-signature', created_at: '2026-11-22T02:00:00Z', from_asset: 'SOL', to_asset: 'USDC', from_amount: 1, to_amount: 150 };
beforeEach(() => { vi.clearAllMocks(); mock.query.mockResolvedValue({ data: [row], error: null }); });
describe('Read-only internal swap cost reconstruction', () => {
  it('accepts a confirmed internal swap only for the actual wallet signer', async () => {
    mock.tx.mockResolvedValue({ meta: { err: null }, transaction: { message: { accountKeys: [{ signer: true, pubkey: { toBase58: () => 'wallet-one' } }] } } });
    const result = await readInternalSwaps('owner-one', 'wallet-one', ledger, 1);
    expect(result[0].fromId).toBe('native:SOL');
    expect(result[0].toId).toBe('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
    expect(result[0].toAmount).toBe(150);
    expect(mock.filters).toHaveBeenCalledWith('user_id', 'owner-one');
    expect(mock.filters).toHaveBeenCalledWith('status', 'confirmed');
  });
  it('rejects another wallet of the same user rather than attributing its cost', async () => {
    mock.tx.mockResolvedValue({ meta: { err: null }, transaction: { message: { accountKeys: [{ signer: true, pubkey: { toBase58: () => 'wallet-other' } }] } } });
    expect(await readInternalSwaps('owner-one', 'wallet-two', ledger, 2)).toEqual([]);
  });
  it('rejects unconfirmed or failed on-chain evidence', async () => {
    mock.tx.mockResolvedValue(null);
    expect(await readInternalSwaps('owner-one', 'wallet-three', ledger, 3)).toEqual([]);
  });
});